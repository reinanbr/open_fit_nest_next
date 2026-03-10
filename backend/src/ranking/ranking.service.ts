import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';

/**
 * Módulo de Ranking e Gamificação
 *
 * Usa Redis Sorted Sets para manter o leaderboard em tempo real:
 * - 'leaderboard:global' → ranking global de XP
 * - 'leaderboard:weekly' → ranking semanal (reset toda segunda)
 *
 * Sistema de XP:
 * - 50 XP base por treino registrado
 * - +1 XP por minuto de treino
 * - Bônus de streak (sequência de dias)
 *
 * Badges são verificadas automaticamente após cada treino.
 */
@Injectable()
export class RankingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  // ─── Leaderboard Global ───────────────────────────────

  async getGlobalLeaderboard(page = 1, pageSize = 20) {
    const start = (page - 1) * pageSize;
    const stop = start + pageSize - 1;

    // Buscar do Redis Sorted Set (maior XP primeiro)
    const entries = await this.redis.zrevrangeWithScores(
      'leaderboard:global',
      start,
      stop,
    );

    if (entries.length === 0) {
      return { data: [], page, pageSize };
    }

    // Buscar dados dos usuários
    const userIds = entries.map((e) => e.member);
    const users = await this.prisma.user.findMany({
      where: { id: { in: userIds } },
      select: {
        id: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        xp: true,
        level: true,
        currentStreak: true,
      },
    });

    const userMap = new Map(users.map((u) => [u.id, u]));

    const data = entries.map((entry, index) => ({
      rank: start + index + 1,
      xp: entry.score,
      user: userMap.get(entry.member) ?? null,
    }));

    return { data, page, pageSize };
  }

  // ─── Leaderboard entre amigos ─────────────────────────

  async getFriendsLeaderboard(userId: string) {
    // Buscar IDs dos seguidos
    const following = await this.prisma.follow.findMany({
      where: { followerId: userId },
      select: { followingId: true },
    });

    const friendIds = [userId, ...following.map((f) => f.followingId)];

    // Buscar scores de todos os amigos do Redis
    const entries: Array<{ userId: string; score: number }> = [];
    for (const id of friendIds) {
      const score = await this.redis.zscore('leaderboard:global', id);
      entries.push({ userId: id, score: score ?? 0 });
    }

    // Ordenar por score (maior primeiro)
    entries.sort((a, b) => b.score - a.score);

    // Buscar dados dos usuários
    const users = await this.prisma.user.findMany({
      where: { id: { in: friendIds } },
      select: {
        id: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        xp: true,
        level: true,
        currentStreak: true,
      },
    });

    const userMap = new Map(users.map((u) => [u.id, u]));

    return entries.map((entry, index) => ({
      rank: index + 1,
      xp: entry.score,
      user: userMap.get(entry.userId) ?? null,
    }));
  }

  // ─── Posição do usuário no ranking ────────────────────

  async getUserRank(userId: string) {
    const rank = await this.redis.zrevrank('leaderboard:global', userId);
    const score = await this.redis.zscore('leaderboard:global', userId);

    return {
      rank: rank !== null ? rank + 1 : null,
      xp: score ?? 0,
    };
  }

  // ─── Badges / Conquistas ──────────────────────────────

  async getUserBadges(userId: string) {
    return this.prisma.userBadge.findMany({
      where: { userId },
      include: {
        badge: true,
      },
      orderBy: { earnedAt: 'desc' },
    });
  }

  async getAllBadges() {
    return this.prisma.badge.findMany({
      orderBy: { category: 'asc' },
    });
  }

  /**
   * Verificar e atribuir badges após um treino.
   * Chamado automaticamente pelo FeedService ao criar workout post.
   */
  async checkAndAwardBadges(userId: string): Promise<string[]> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        xp: true,
        currentStreak: true,
        _count: { select: { workouts: true } },
      },
    });

    if (!user) return [];

    // Buscar todas as badges que o usuário ainda não tem
    const existingBadgeIds = await this.prisma.userBadge.findMany({
      where: { userId },
      select: { badgeId: true },
    });

    const existingIds = new Set(existingBadgeIds.map((b) => b.badgeId));

    const allBadges = await this.prisma.badge.findMany();
    const newBadges: string[] = [];

    for (const badge of allBadges) {
      if (existingIds.has(badge.id)) continue;

      let earned = false;

      switch (badge.category) {
        case 'STREAK':
          earned = user.currentStreak >= badge.requirement;
          break;
        case 'WORKOUT_COUNT':
          earned = user._count.workouts >= badge.requirement;
          break;
        case 'XP_MILESTONE':
          earned = user.xp >= badge.requirement;
          break;
        default:
          break;
      }

      if (earned) {
        await this.prisma.userBadge.create({
          data: { userId, badgeId: badge.id },
        });

        // Adicionar XP bônus da badge
        if (badge.xpReward > 0) {
          await this.prisma.user.update({
            where: { id: userId },
            data: { xp: { increment: badge.xpReward } },
          });
          await this.redis.zincrby('leaderboard:global', badge.xpReward, userId);
        }

        newBadges.push(badge.name);
      }
    }

    return newBadges;
  }

  // ─── Stats do usuário ─────────────────────────────────

  async getUserStats(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        xp: true,
        level: true,
        currentStreak: true,
        longestStreak: true,
      },
    });

    const workoutStats = await this.prisma.workout.aggregate({
      where: { userId },
      _count: true,
      _sum: {
        duration: true,
        calories: true,
        xpEarned: true,
      },
    });

    const rank = await this.getUserRank(userId);

    const badgeCount = await this.prisma.userBadge.count({
      where: { userId },
    });

    return {
      ...user,
      globalRank: rank.rank,
      totalWorkouts: workoutStats._count,
      totalMinutes: workoutStats._sum.duration ?? 0,
      totalCalories: workoutStats._sum.calories ?? 0,
      totalXpFromWorkouts: workoutStats._sum.xpEarned ?? 0,
      badgeCount,
    };
  }
}
