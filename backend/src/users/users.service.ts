import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { UpdateProfileDto } from './dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  // ─── Perfil público ───────────────────────────────────

  async getProfile(username: string) {
    const user = await this.prisma.user.findUnique({
      where: { username },
      select: {
        id: true,
        username: true,
        displayName: true,
        bio: true,
        avatarUrl: true,
        xp: true,
        level: true,
        currentStreak: true,
        longestStreak: true,
        createdAt: true,
        _count: {
          select: {
            followers: true,
            following: true,
            posts: true,
            workouts: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    return user;
  }

  // ─── Atualizar perfil ─────────────────────────────────

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    return this.prisma.user.update({
      where: { id: userId },
      data: dto,
      select: {
        id: true,
        username: true,
        displayName: true,
        bio: true,
        avatarUrl: true,
      },
    });
  }

  // ─── Seguir / Desseguir ───────────────────────────────

  async follow(followerId: string, targetUsername: string) {
    const target = await this.prisma.user.findUnique({
      where: { username: targetUsername },
      select: { id: true },
    });

    if (!target) {
      throw new NotFoundException('Usuário não encontrado');
    }

    if (target.id === followerId) {
      throw new ConflictException('Não é possível seguir a si mesmo');
    }

    try {
      await this.prisma.follow.create({
        data: {
          followerId,
          followingId: target.id,
        },
      });
    } catch {
      throw new ConflictException('Você já segue este usuário');
    }

    return { message: 'Seguindo com sucesso' };
  }

  async unfollow(followerId: string, targetUsername: string) {
    const target = await this.prisma.user.findUnique({
      where: { username: targetUsername },
      select: { id: true },
    });

    if (!target) {
      throw new NotFoundException('Usuário não encontrado');
    }

    await this.prisma.follow.deleteMany({
      where: {
        followerId,
        followingId: target.id,
      },
    });

    return { message: 'Deixou de seguir' };
  }

  // ─── Verificar se segue ───────────────────────────────

  async isFollowing(followerId: string, targetId: string): Promise<boolean> {
    const follow = await this.prisma.follow.findUnique({
      where: {
        followerId_followingId: {
          followerId,
          followingId: targetId,
        },
      },
    });
    return !!follow;
  }

  // ─── Listar seguidores / seguindo ─────────────────────

  async getFollowers(username: string, cursor?: string, take = 20) {
    const user = await this.prisma.user.findUnique({
      where: { username },
      select: { id: true },
    });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    const followers = await this.prisma.follow.findMany({
      where: { followingId: user.id },
      take: take + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        follower: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarUrl: true,
          },
        },
      },
    });

    const hasMore = followers.length > take;
    const data = hasMore ? followers.slice(0, take) : followers;
    const nextCursor = hasMore ? data[data.length - 1].id : null;

    return {
      data: data.map((f) => f.follower),
      nextCursor,
      hasMore,
    };
  }

  async getFollowing(username: string, cursor?: string, take = 20) {
    const user = await this.prisma.user.findUnique({
      where: { username },
      select: { id: true },
    });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    const following = await this.prisma.follow.findMany({
      where: { followerId: user.id },
      take: take + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        following: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarUrl: true,
          },
        },
      },
    });

    const hasMore = following.length > take;
    const data = hasMore ? following.slice(0, take) : following;
    const nextCursor = hasMore ? data[data.length - 1].id : null;

    return {
      data: data.map((f) => f.following),
      nextCursor,
      hasMore,
    };
  }

  // ─── Buscar usuários ─────────────────────────────────

  async searchUsers(query: string, take = 20) {
    return this.prisma.user.findMany({
      where: {
        OR: [
          { username: { contains: query, mode: 'insensitive' } },
          { displayName: { contains: query, mode: 'insensitive' } },
        ],
      },
      take,
      select: {
        id: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        bio: true,
      },
    });
  }
}
