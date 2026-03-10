import { io, Socket } from 'socket.io-client';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? 'ws://localhost:4000';

let socket: Socket | null = null;

/**
 * Conecta ao WebSocket do chat com autenticação JWT.
 */
export function connectSocket(token: string): Socket {
  if (socket?.connected) return socket;

  socket = io(`${WS_URL}/chat`, {
    auth: { token },
    transports: ['websocket'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: 10,
  });

  socket.on('connect', () => {
    console.log('[Socket] Connected:', socket?.id);
  });

  socket.on('disconnect', (reason) => {
    console.log('[Socket] Disconnected:', reason);
  });

  socket.on('connect_error', (error) => {
    console.error('[Socket] Connection error:', error.message);
  });

  return socket;
}

/** Retorna a instância atual do socket */
export function getSocket(): Socket | null {
  return socket;
}

/** Desconecta o socket */
export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

/** Entrar em uma sala de chat */
export function joinRoom(roomId: string): void {
  socket?.emit('join_room', { roomId });
}

/** Sair de uma sala de chat */
export function leaveRoom(roomId: string): void {
  socket?.emit('leave_room', { roomId });
}

/** Enviar mensagem */
export function sendMessage(roomId: string, content: string): void {
  socket?.emit('send_message', { roomId, content });
}

/** Indicador de digitação */
export function emitTyping(roomId: string, isTyping: boolean): void {
  socket?.emit('typing', { roomId, isTyping });
}

/** Marcar mensagens como lidas */
export function markRead(roomId: string): void {
  socket?.emit('mark_read', { roomId });
}
