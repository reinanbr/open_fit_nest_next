'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Heart, MessageCircle, Share2, Dumbbell, Flame, Clock, Zap } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Avatar } from '@/components/ui/avatar';
import { api } from '@/lib/api';
import { timeAgo, formatDuration, formatNumber } from '@/lib/utils';

interface PostProps {
  post: {
    id: string;
    content: string;
    type: string;
    likesCount: number;
    commentsCount: number;
    sharesCount: number;
    createdAt: string;
    isLiked?: boolean;
    author: {
      id: string;
      username: string;
      displayName: string;
      avatarUrl: string | null;
    };
    media: Array<{
      id: string;
      url: string;
      thumbnailUrl: string | null;
      type: string;
      status: string;
    }>;
    workout: {
      id: string;
      title: string;
      duration: number;
      calories: number | null;
      type: string;
      xpEarned: number;
      exercises: Array<{
        name: string;
        sets: number | null;
        reps: number | null;
        weight: number | null;
      }>;
    } | null;
  };
}

export function PostCard({ post }: PostProps) {
  const queryClient = useQueryClient();
  const [liked, setLiked] = useState(post.isLiked ?? false);
  const [likesCount, setLikesCount] = useState(post.likesCount);

  const likeMutation = useMutation({
    mutationFn: async () => {
      if (liked) {
        await api.delete(`/feed/post/${post.id}/like`);
      } else {
        await api.post(`/feed/post/${post.id}/like`);
      }
    },
    onMutate: () => {
      setLiked(!liked);
      setLikesCount(liked ? likesCount - 1 : likesCount + 1);
    },
    onError: () => {
      setLiked(liked);
      setLikesCount(post.likesCount);
    },
  });

  return (
    <article className="card space-y-3">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href={`/profile/${post.author.username}`}>
          <Avatar src={post.author.avatarUrl} alt={post.author.displayName} />
        </Link>
        <div className="flex-1">
          <Link
            href={`/profile/${post.author.username}`}
            className="text-sm font-semibold text-neutral-900 hover:underline"
          >
            {post.author.displayName}
          </Link>
          <p className="text-xs text-neutral-400">
            @{post.author.username} · {timeAgo(post.createdAt)}
          </p>
        </div>
        {post.type === 'WORKOUT' && (
          <div className="flex items-center gap-1 rounded-full bg-brand-50 px-2 py-1 text-xs font-medium text-brand-600">
            <Dumbbell className="h-3 w-3" />
            Treino
          </div>
        )}
      </div>

      {/* Workout card */}
      {post.workout && (
        <div className="rounded-lg bg-gradient-to-r from-brand-50 to-emerald-50 p-4">
          <h3 className="font-semibold text-neutral-900">{post.workout.title}</h3>
          <div className="mt-2 flex gap-4 text-sm text-neutral-600">
            <span className="flex items-center gap-1">
              <Clock className="h-4 w-4 text-brand-500" />
              {formatDuration(post.workout.duration)}
            </span>
            {post.workout.calories && (
              <span className="flex items-center gap-1">
                <Flame className="h-4 w-4 text-orange-500" />
                {post.workout.calories} kcal
              </span>
            )}
            <span className="flex items-center gap-1">
              <Zap className="h-4 w-4 text-yellow-500" />
              +{post.workout.xpEarned} XP
            </span>
          </div>

          {/* Exercise list */}
          {post.workout.exercises.length > 0 && (
            <div className="mt-3 space-y-1">
              {post.workout.exercises.map((ex, i) => (
                <div key={i} className="flex items-center gap-2 text-sm text-neutral-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-400" />
                  <span className="flex-1">{ex.name}</span>
                  {ex.sets && ex.reps && (
                    <span className="text-neutral-400">
                      {ex.sets}x{ex.reps}
                      {ex.weight ? ` @ ${ex.weight}kg` : ''}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Content */}
      <p className="text-sm text-neutral-800 whitespace-pre-wrap">{post.content}</p>

      {/* Media */}
      {post.media.length > 0 && (
        <div className="grid gap-2">
          {post.media.map((m) => (
            <div key={m.id} className="overflow-hidden rounded-lg">
              {m.type === 'IMAGE' ? (
                <img
                  src={m.url}
                  alt=""
                  className="w-full object-cover"
                  loading="lazy"
                />
              ) : (
                <video
                  src={m.url}
                  poster={m.thumbnailUrl ?? undefined}
                  controls
                  className="w-full"
                />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-6 pt-1">
        <button
          onClick={() => likeMutation.mutate()}
          className="flex items-center gap-1.5 text-sm transition-colors"
        >
          <Heart
            className={`h-5 w-5 ${
              liked ? 'fill-red-500 text-red-500' : 'text-neutral-400'
            }`}
          />
          <span className={liked ? 'text-red-500' : 'text-neutral-500'}>
            {formatNumber(likesCount)}
          </span>
        </button>

        <Link
          href={`/feed/post/${post.id}`}
          className="flex items-center gap-1.5 text-sm text-neutral-500 transition-colors hover:text-brand-600"
        >
          <MessageCircle className="h-5 w-5" />
          {formatNumber(post.commentsCount)}
        </Link>

        <button className="flex items-center gap-1.5 text-sm text-neutral-500 transition-colors hover:text-brand-600">
          <Share2 className="h-5 w-5" />
          {formatNumber(post.sharesCount)}
        </button>
      </div>
    </article>
  );
}
