import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { ChatService } from './chat.service';
import { JwtPayload } from '../auth/strategies/jwt.strategy';

/**
 * WebSocket Gateway para chat em tempo real.
 *
 * Eventos:
 *  - 'send_message':    cliente envia mensagem → servidor retransmite para sala
 *  - 'join_room':       cliente entra em uma sala
 *  - 'leave_room':      cliente sai de uma sala
 *  - 'mark_read':       cliente marca mensagens como lidas
 *  - 'typing':          indicador de digitação
 *  - 'new_message':     servidor emite nova mensagem para a sala
 *  - 'user_online':     servidor emite status online
 *  - 'user_offline':    servidor emite status offline
 */
@WebSocketGateway({
  cors: {
    origin: '*', // Em produção, restringir ao domínio do frontend
  },
  namespace: '/chat',
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  /** Mapeamento socketId → userId para rastrear conexões */
  private connectedUsers = new Map<string, string>();

  constructor(
    private readonly chatService: ChatService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  // ─── Conexão: autenticar via JWT no handshake ─────────

  async handleConnection(client: Socket) {
    try {
      const token =
        client.handshake.auth?.token ??
        client.handshake.headers.authorization?.replace('Bearer ', '');

      if (!token) {
        client.disconnect();
        return;
      }

      const payload = this.jwtService.verify<JwtPayload>(token, {
        secret: this.config.get<string>('JWT_SECRET'),
      });

      // Salvar mapeamento socket → user
      this.connectedUsers.set(client.id, payload.sub);

      // Entrar na sala pessoal (para notificações diretas)
      await client.join(`user:${payload.sub}`);

      // Marcar como online
      await this.chatService.setOnlineStatus(payload.sub, true);

      // Notificar outros usuários que este ficou online
      client.broadcast.emit('user_online', { userId: payload.sub });
    } catch {
      client.disconnect();
    }
  }

  // ─── Desconexão ───────────────────────────────────────

  async handleDisconnect(client: Socket) {
    const userId = this.connectedUsers.get(client.id);
    if (userId) {
      this.connectedUsers.delete(client.id);

      // Verificar se o usuário ainda tem outras conexões ativas
      const stillConnected = Array.from(this.connectedUsers.values()).includes(userId);

      if (!stillConnected) {
        await this.chatService.setOnlineStatus(userId, false);
        client.broadcast.emit('user_offline', { userId });
      }
    }
  }

  // ─── Entrar em sala ───────────────────────────────────

  @SubscribeMessage('join_room')
  async handleJoinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: string },
  ) {
    await client.join(`room:${data.roomId}`);
    return { event: 'joined_room', data: { roomId: data.roomId } };
  }

  // ─── Sair de sala ────────────────────────────────────

  @SubscribeMessage('leave_room')
  async handleLeaveRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: string },
  ) {
    await client.leave(`room:${data.roomId}`);
    return { event: 'left_room', data: { roomId: data.roomId } };
  }

  // ─── Enviar mensagem ─────────────────────────────────

  @SubscribeMessage('send_message')
  async handleSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: string; content: string },
  ) {
    const userId = this.connectedUsers.get(client.id);
    if (!userId) return;

    const message = await this.chatService.sendMessage(
      userId,
      data.roomId,
      data.content,
    );

    // Emitir para todos na sala (incluindo o remetente)
    this.server.to(`room:${data.roomId}`).emit('new_message', message);

    return { event: 'message_sent', data: message };
  }

  // ─── Marcar como lido ─────────────────────────────────

  @SubscribeMessage('mark_read')
  async handleMarkRead(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: string },
  ) {
    const userId = this.connectedUsers.get(client.id);
    if (!userId) return;

    await this.chatService.markAsRead(userId, data.roomId);

    // Notificar a sala que as mensagens foram lidas
    this.server.to(`room:${data.roomId}`).emit('messages_read', {
      roomId: data.roomId,
      userId,
    });
  }

  // ─── Indicador de digitação ───────────────────────────

  @SubscribeMessage('typing')
  async handleTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: string; isTyping: boolean },
  ) {
    const userId = this.connectedUsers.get(client.id);
    if (!userId) return;

    // Emitir para outros na sala (não para o remetente)
    client.to(`room:${data.roomId}`).emit('user_typing', {
      roomId: data.roomId,
      userId,
      isTyping: data.isTyping,
    });
  }

  // ─── Helper: enviar notificação push para um usuário ──

  async sendNotificationToUser(userId: string, notification: Record<string, unknown>) {
    this.server.to(`user:${userId}`).emit('notification', notification);
  }
}
