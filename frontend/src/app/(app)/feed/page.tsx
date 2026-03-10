'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { PostCard } from '@/components/feed/post-card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { useAuthStore } from '@/lib/store';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface Post {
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
}

interface FeedResponse {
  data: Post[];
  nextCursor: string | null;
  hasMore: boolean;
}

export default function FeedPage() {
  const { isAuthenticated } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
  } = useInfiniteQuery<FeedResponse>({
    queryKey: ['feed'],
    queryFn: async ({ pageParam }) => {
      const params = pageParam ? `?cursor=${pageParam}` : '';
      const { data } = await api.get(`/feed${params}`);
      return data;
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    initialPageParam: undefined as string | undefined,
    enabled: isAuthenticated,
  });

  if (isLoading) return <LoadingSpinner />;

  const posts = data?.pages.flatMap((page) => page.data) ?? [];

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-neutral-900">Seu Feed</h1>

      {posts.length === 0 ? (
        <div className="card text-center">
          <p className="text-neutral-500">
            Nenhum post ainda. Siga outros usuários ou publique um treino!
          </p>
        </div>
      ) : (
        <>
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}

          {hasNextPage && (
            <div className="text-center">
              <button
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                className="btn-secondary"
              >
                {isFetchingNextPage ? 'Carregando...' : 'Carregar mais'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
