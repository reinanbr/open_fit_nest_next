import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class ChatService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  // ─── Criar ou buscar sala DM existente ────────────────

  async getOrCreateDmRoom(userId: string, targetUserId: string) {
    // Buscar sala DM existente entre os dois usuários
    const existingRoom = await this.prisma.chatRoom.findFirst({
      where: {
        isGroup: false,
        AND: [
          { members: { some: { userId } } },
          { members: { some: { userId: targetUserId } } },
        ],
      },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                displayName: true,
                avatarUrl: true,
                isOnline: true,
              },
            },
          },
        },
      },
    });

    if (existingRoom) {
      return existingRoom;
    }

    // Verificar se o target existe
    const targetUser = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true },
    });

    if (!targetUser) {
      throw new NotFoundException('Usuário não encontrado');
    }

    // Criar nova sala de DM
    return this.prisma.chatRoom.create({
      data: {
        isGroup: false,
        members: {
          create: [{ userId }, { userId: targetUserId }],
        },
      },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                displayName: true,
                avatarUrl: true,
                isOnline: true,
              },
            },
          },
        },
      },
    });
  }

  // ─── Listar salas do usuário ──────────────────────────

  async getUserRooms(userId: string) {
    const rooms = await this.prisma.chatRoom.findMany({
      where: {
        members: { some: { userId } },
      },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                displayName: true,
                avatarUrl: true,
                isOnline: true,
              },
            },
          },
        },
        messages: {
          take: 1,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            content: true,
            createdAt: true,
            senderId: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return rooms.map((room) => ({
      ...room,
      // Para DMs, mostrar o outro usuário
      otherUser: room.isGroup
        ? null
        : room.members.find((m) => m.userId !== userId)?.user ?? null,
      lastMessage: room.messages[0] ?? null,
    }));
  }

  // ─── Enviar mensagem ─────────────────────────────────

  async sendMessage(senderId: string, roomId: string, content: string) {
    // Verificar se o usuário é membro da sala
    const membership = await this.prisma.chatRoomMember.findFirst({
      where: { roomId, userId: senderId },
    });

    if (!membership) {
      throw new NotFoundException('Sala não encontrada');
    }

    const message = await this.prisma.message.create({
      data: {
        roomId,
        senderId,
        content,
      },
      select: {
        id: true,
        content: true,
        type: true,
        createdAt: true,
        sender: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarUrl: true,
          },
        },
      },
    });

    return message;
  }

  // ─── Listar mensagens de uma sala (cursor pagination) ─

  async getRoomMessages(userId: string, roomId: string, cursor?: string, take = 50) {
    // Verificar membership
    const membership = await this.prisma.chatRoomMember.findFirst({
      where: { roomId, userId },
    });

    if (!membership) {
      throw new NotFoundException('Sala não encontrada');
    }

    const messages = await this.prisma.message.findMany({
      where: { roomId },
      take: take + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        content: true,
        type: true,
        readAt: true,
        createdAt: true,
        sender: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarUrl: true,
          },
        },
      },
    });

    const hasMore = messages.length > take;
    const data = hasMore ? messages.slice(0, take) : messages;
    const nextCursor = hasMore ? data[data.length - 1].id : null;

    return { data, nextCursor, hasMore };
  }

  // ─── Marcar mensagens como lidas ──────────────────────

  async markAsRead(userId: string, roomId: string) {
    await this.prisma.message.updateMany({
      where: {
        roomId,
        senderId: { not: userId },
        readAt: null,
      },
      data: { readAt: new Date() },
    });
  }

  // ─── Status online/offline ────────────────────────────

  async setOnlineStatus(userId: string, isOnline: boolean) {
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        isOnline,
        lastSeenAt: isOnline ? undefined : new Date(),
      },
    });

    // Cachear status no Redis para acesso rápido
    if (isOnline) {
      await this.redis.set(`user:online:${userId}`, '1', 300); // TTL 5 min
    } else {
      await this.redis.del(`user:online:${userId}`);
    }
  }
}
