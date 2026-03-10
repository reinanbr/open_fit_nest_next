'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import {
  useQuery,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import {
  UserPlus,
  UserMinus,
  MessageCircle,
  Calendar,
  MapPin,
  Flame,
  Dumbbell,
  Star,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Avatar } from '@/components/ui/avatar';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { PostCard } from '@/components/feed/post-card';
import { formatNumber, timeAgo } from '@/lib/utils';
import { useAuthStore } from '@/lib/store';

interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  coverUrl: string | null;
  xp: number;
  currentStreak: number;
  createdAt: string;
  _count: {
    followers: number;
    following: number;
    posts: number;
  };
}

export default function ProfilePage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const username = params.username as string;
  const { user: me, isAuthenticated } = useAuthStore();
  const isOwnProfile = me?.username === username;

  const { data: profile, isLoading } = useQuery<UserProfile>({
    queryKey: ['profile', username],
    queryFn: async () => {
      const { data } = await api.get(`/users/${username}`);
      return data;
    },
    enabled: !!username,
  });

  const { data: isFollowing } = useQuery<boolean>({
    queryKey: ['isFollowing', username],
    queryFn: async () => {
      const { data } = await api.get(`/users/${username}/is-following`);
      return data.following;
    },
    enabled: isAuthenticated && !isOwnProfile,
  });

  const {
    data: postsData,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ['userPosts', username],
    queryFn: async ({ pageParam }: { pageParam: string | undefined }) => {
      const params = new URLSearchParams({ limit: '10' });
      if (pageParam) params.set('cursor', pageParam);
      const { data } = await api.get(
        `/feed/user/${username}?${params.toString()}`,
      );
      return data;
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage: any) => lastPage.nextCursor ?? undefined,
    enabled: !!username,
  });

  const followMutation = useMutation({
    mutationFn: async () => {
      if (isFollowing) {
        await api.delete(`/users/${username}/follow`);
      } else {
        await api.post(`/users/${username}/follow`);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['isFollowing', username] });
      queryClient.invalidateQueries({ queryKey: ['profile', username] });
    },
  });

  const handleStartChat = async () => {
    if (!profile) return;
    try {
      const { data } = await api.post('/chat/dm', { userId: profile.id });
      router.push(`/chat/${data.id}`);
    } catch {
      // room may already exist
    }
  };

  const posts = postsData?.pages.flatMap((p: any) => p.data ?? p) ?? [];

  if (isLoading) return <LoadingSpinner />;
  if (!profile) {
    return (
      <div className="card text-center">
        <p className="text-neutral-500">Usuário não encontrado.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Cover + avatar */}
      <div className="relative">
        <div className="h-32 rounded-t-xl bg-gradient-to-r from-emerald-400 to-teal-500 sm:h-40">
          {profile.coverUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.coverUrl}
              alt="cover"
              className="h-full w-full rounded-t-xl object-cover"
            />
          )}
        </div>
        <div className="absolute -bottom-12 left-4">
          <div className="h-24 w-24 rounded-full border-4 border-white bg-white">
            <Avatar src={profile.avatarUrl} alt={profile.displayName} size="lg" />
          </div>
        </div>
      </div>

      {/* Info section */}
      <div className="card pt-14">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold text-neutral-900">
              {profile.displayName}
            </h1>
            <p className="text-sm text-neutral-500">@{profile.username}</p>
          </div>

          {isAuthenticated && !isOwnProfile && (
            <div className="flex gap-2">
              <button
                onClick={() => followMutation.mutate()}
                disabled={followMutation.isPending}
                className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                  isFollowing
                    ? 'border border-neutral-300 text-neutral-700 hover:bg-neutral-50'
                    : 'bg-emerald-600 text-white hover:bg-emerald-700'
                }`}
              >
                {isFollowing ? (
                  <>
                    <UserMinus className="h-4 w-4" /> Seguindo
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" /> Seguir
                  </>
                )}
              </button>
              <button
                onClick={handleStartChat}
                className="flex items-center gap-1.5 rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-700 transition-colors hover:bg-neutral-50"
              >
                <MessageCircle className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {profile.bio && (
          <p className="mt-3 text-sm text-neutral-700">{profile.bio}</p>
        )}

        {/* Meta */}
        <div className="mt-3 flex flex-wrap gap-4 text-xs text-neutral-500">
          <span className="flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            Entrou {timeAgo(profile.createdAt)}
          </span>
        </div>

        {/* Stats row */}
        <div className="mt-4 flex gap-6 border-t border-neutral-100 pt-4 text-sm">
          <div>
            <span className="font-bold text-neutral-900">
              {formatNumber(profile._count.following)}
            </span>{' '}
            <span className="text-neutral-500">seguindo</span>
          </div>
          <div>
            <span className="font-bold text-neutral-900">
              {formatNumber(profile._count.followers)}
            </span>{' '}
            <span className="text-neutral-500">seguidores</span>
          </div>
          <div>
            <span className="font-bold text-neutral-900">
              {formatNumber(profile._count.posts)}
            </span>{' '}
            <span className="text-neutral-500">posts</span>
          </div>
        </div>

        {/* XP / Streak */}
        <div className="mt-4 flex gap-3">
          <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">
            <Star className="h-3.5 w-3.5" />
            {formatNumber(profile.xp)} XP
          </div>
          <div className="flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1.5 text-xs font-medium text-orange-700">
            <Flame className="h-3.5 w-3.5" />
            {profile.currentStreak} dias
          </div>
        </div>
      </div>

      {/* Posts */}
      <div>
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-neutral-700">
          <Dumbbell className="h-4 w-4" />
          Publicações
        </h2>
        {posts.length === 0 ? (
          <div className="card text-center">
            <p className="text-sm text-neutral-500">Nenhuma publicação ainda.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {posts.map((post: any) => (
              <PostCard key={post.id} post={post} />
            ))}
            {hasNextPage && (
              <button
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                className="btn-ghost w-full"
              >
                {isFetchingNextPage ? 'Carregando...' : 'Ver mais'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
