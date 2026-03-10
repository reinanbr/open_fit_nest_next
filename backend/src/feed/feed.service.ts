import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PostType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import {
  CreatePostDto,
  CreateWorkoutPostDto,
  CreateCommentDto,
} from './dto';

/** Seleção padrão de campos do post para evitar repetição */
const POST_SELECT = {
  id: true,
  content: true,
  type: true,
  likesCount: true,
  commentsCount: true,
  sharesCount: true,
  createdAt: true,
  author: {
    select: {
      id: true,
      username: true,
      displayName: true,
      avatarUrl: true,
    },
  },
  media: {
    select: {
      id: true,
      url: true,
      thumbnailUrl: true,
      type: true,
      status: true,
    },
  },
  workout: {
    select: {
      id: true,
      title: true,
      duration: true,
      calories: true,
      type: true,
      xpEarned: true,
      exercises: {
        select: {
          name: true,
          sets: true,
          reps: true,
          weight: true,
          duration: true,
        },
        orderBy: { order: 'asc' as const },
      },
    },
  },
} as const;

@Injectable()
export class FeedService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  // ─── Feed personalizado (posts dos seguidos) ──────────

  async getFeed(userId: string, cursor?: string, take = 20) {
    // Buscar IDs dos usuários seguidos
    const following = await this.prisma.follow.findMany({
      where: { followerId: userId },
      select: { followingId: true },
    });

    const followingIds = [
      userId, // incluir posts do próprio usuário
      ...following.map((f) => f.followingId),
    ];

    const posts = await this.prisma.post.findMany({
      where: { authorId: { in: followingIds } },
      take: take + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      orderBy: { createdAt: 'desc' },
      select: POST_SELECT,
    });

    const hasMore = posts.length > take;
    const data = hasMore ? posts.slice(0, take) : posts;
    const nextCursor = hasMore ? data[data.length - 1].id : null;

    // Verificar quais posts o usuário curtiu (batch)
    const likedPostIds = await this.getLikedPostIds(
      userId,
      data.map((p) => p.id),
    );

    return {
      data: data.map((post) => ({
        ...post,
        isLiked: likedPostIds.has(post.id),
      })),
      nextCursor,
      hasMore,
    };
  }

  // ─── Feed global (explorar) ───────────────────────────

  async getExploreFeed(cursor?: string, take = 20) {
    const posts = await this.prisma.post.findMany({
      take: take + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      orderBy: { createdAt: 'desc' },
      select: POST_SELECT,
    });

    const hasMore = posts.length > take;
    const data = hasMore ? posts.slice(0, take) : posts;
    const nextCursor = hasMore ? data[data.length - 1].id : null;

    return { data, nextCursor, hasMore };
  }

  // ─── Posts de um usuário ──────────────────────────────

  async getUserPosts(username: string, cursor?: string, take = 20) {
    const user = await this.prisma.user.findUnique({
      where: { username },
      select: { id: true },
    });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    const posts = await this.prisma.post.findMany({
      where: { authorId: user.id },
      take: take + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      orderBy: { createdAt: 'desc' },
      select: POST_SELECT,
    });

    const hasMore = posts.length > take;
    const data = hasMore ? posts.slice(0, take) : posts;
    const nextCursor = hasMore ? data[data.length - 1].id : null;

    return { data, nextCursor, hasMore };
  }

  // ─── Criar post simples ──────────────────────────────

  async createPost(userId: string, dto: CreatePostDto) {
    const post = await this.prisma.post.create({
      data: {
        authorId: userId,
        content: dto.content,
        type: dto.type ?? PostType.TEXT,
        ...(dto.mediaIds && {
          media: {
            connect: dto.mediaIds.map((id) => ({ id })),
          },
        }),
      },
      select: POST_SELECT,
    });

    return post;
  }

  // ─── Criar post de treino (com XP) ───────────────────

  async createWorkoutPost(userId: string, dto: CreateWorkoutPostDto) {
    // Calcular XP: base 50 + 1 XP por minuto de treino
    const xpEarned = 50 + dto.duration;

    const post = await this.prisma.$transaction(async (tx) => {
      // Criar o post
      const newPost = await tx.post.create({
        data: {
          authorId: userId,
          content: dto.content,
          type: PostType.WORKOUT,
          workout: {
            create: {
              userId,
              title: dto.title,
              description: dto.description,
              duration: dto.duration,
              calories: dto.calories,
              type: dto.workoutType,
              xpEarned,
              exercises: dto.exercises
                ? {
                    create: dto.exercises.map((ex, index) => ({
                      ...ex,
                      order: index,
                    })),
                  }
                : undefined,
            },
          },
        },
        select: POST_SELECT,
      });

      // Atualizar XP e streak do usuário
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { lastWorkoutAt: true, currentStreak: true, longestStreak: true, xp: true },
      });

      let newStreak = 1;
      if (user?.lastWorkoutAt) {
        const lastDate = new Date(user.lastWorkoutAt);
        const today = new Date();
        const diffDays = Math.floor(
          (today.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24),
        );
        if (diffDays === 1) {
          newStreak = user.currentStreak + 1;
        } else if (diffDays === 0) {
          newStreak = user.currentStreak; // mesmo dia
        }
      }

      const newXp = (user?.xp ?? 0) + xpEarned;
      const newLevel = Math.floor(newXp / 1000) + 1; // Level up a cada 1000 XP

      await tx.user.update({
        where: { id: userId },
        data: {
          xp: newXp,
          level: newLevel,
          currentStreak: newStreak,
          longestStreak: Math.max(newStreak, user?.longestStreak ?? 0),
          lastWorkoutAt: new Date(),
        },
      });

      return newPost;
    });

    // Atualizar leaderboard no Redis
    await this.redis.zincrby('leaderboard:global', xpEarned, userId);

    return post;
  }

  // ─── Post único ───────────────────────────────────────

  async getPost(postId: string) {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      select: POST_SELECT,
    });

    if (!post) {
      throw new NotFoundException('Post não encontrado');
    }

    return post;
  }

  // ─── Deletar post ────────────────────────────────────

  async deletePost(userId: string, postId: string) {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      select: { authorId: true },
    });

    if (!post) {
      throw new NotFoundException('Post não encontrado');
    }

    if (post.authorId !== userId) {
      throw new ForbiddenException('Sem permissão para deletar este post');
    }

    await this.prisma.post.delete({ where: { id: postId } });
    return { message: 'Post deletado' };
  }

  // ─── Like / Unlike ───────────────────────────────────

  async likePost(userId: string, postId: string) {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      select: { id: true },
    });

    if (!post) {
      throw new NotFoundException('Post não encontrado');
    }

    await this.prisma.$transaction([
      this.prisma.like.create({
        data: { postId, userId },
      }),
      this.prisma.post.update({
        where: { id: postId },
        data: { likesCount: { increment: 1 } },
      }),
    ]);

    return { message: 'Post curtido' };
  }

  async unlikePost(userId: string, postId: string) {
    await this.prisma.$transaction([
      this.prisma.like.deleteMany({
        where: { postId, userId },
      }),
      this.prisma.post.update({
        where: { id: postId },
        data: { likesCount: { decrement: 1 } },
      }),
    ]);

    return { message: 'Like removido' };
  }

  // ─── Comentários ──────────────────────────────────────

  async getComments(postId: string, cursor?: string, take = 20) {
    const comments = await this.prisma.comment.findMany({
      where: { postId },
      take: take + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        content: true,
        createdAt: true,
        author: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarUrl: true,
          },
        },
      },
    });

    const hasMore = comments.length > take;
    const data = hasMore ? comments.slice(0, take) : comments;
    const nextCursor = hasMore ? data[data.length - 1].id : null;

    return { data, nextCursor, hasMore };
  }

  async addComment(userId: string, postId: string, dto: CreateCommentDto) {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      select: { id: true },
    });

    if (!post) {
      throw new NotFoundException('Post não encontrado');
    }

    const [comment] = await this.prisma.$transaction([
      this.prisma.comment.create({
        data: {
          postId,
          authorId: userId,
          content: dto.content,
        },
        select: {
          id: true,
          content: true,
          createdAt: true,
          author: {
            select: {
              id: true,
              username: true,
              displayName: true,
              avatarUrl: true,
            },
          },
        },
      }),
      this.prisma.post.update({
        where: { id: postId },
        data: { commentsCount: { increment: 1 } },
      }),
    ]);

    return comment;
  }

  // ─── Share ────────────────────────────────────────────

  async sharePost(userId: string, postId: string) {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      select: { id: true },
    });

    if (!post) {
      throw new NotFoundException('Post não encontrado');
    }

    await this.prisma.$transaction([
      this.prisma.share.create({
        data: { postId, userId },
      }),
      this.prisma.post.update({
        where: { id: postId },
        data: { sharesCount: { increment: 1 } },
      }),
    ]);

    return { message: 'Post compartilhado' };
  }

  // ─── Helpers ──────────────────────────────────────────

  private async getLikedPostIds(
    userId: string,
    postIds: string[],
  ): Promise<Set<string>> {
    const likes = await this.prisma.like.findMany({
      where: {
        userId,
        postId: { in: postIds },
      },
      select: { postId: true },
    });
    return new Set(likes.map((l) => l.postId));
  }
}
