'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Trophy, Medal, Flame, Star, Users } from 'lucide-react';
import { api } from '@/lib/api';
import { Avatar } from '@/components/ui/avatar';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { formatNumber } from '@/lib/utils';
import { useAuthStore } from '@/lib/store';
import Link from 'next/link';

interface LeaderboardEntry {
  userId: string;
  xp: number;
  rank: number;
  user: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string | null;
  };
}

interface Badge {
  id: string;
  name: string;
  description: string;
  iconUrl: string | null;
  category: string;
  earnedAt?: string;
}

interface UserStats {
  totalWorkouts: number;
  totalXp: number;
  currentStreak: number;
  longestStreak: number;
  totalDuration: number;
  totalCalories: number;
}

type Tab = 'global' | 'friends';

const rankIcons: Record<number, React.ReactNode> = {
  1: <Trophy className="h-5 w-5 text-yellow-500" />,
  2: <Medal className="h-5 w-5 text-neutral-400" />,
  3: <Medal className="h-5 w-5 text-amber-700" />,
};

export default function RankingPage() {
  const { user, isAuthenticated } = useAuthStore();
  const [tab, setTab] = useState<Tab>('global');

  const { data: leaderboard, isLoading: loadingBoard } = useQuery<
    LeaderboardEntry[]
  >({
    queryKey: ['leaderboard', tab],
    queryFn: async () => {
      const endpoint =
        tab === 'global' ? '/ranking/leaderboard' : '/ranking/leaderboard/friends';
      const { data } = await api.get(endpoint);
      return data;
    },
    enabled: isAuthenticated,
  });

  const { data: myRank } = useQuery<{ rank: number; xp: number }>({
    queryKey: ['myRank'],
    queryFn: async () => {
      const { data } = await api.get('/ranking/me');
      return data;
    },
    enabled: isAuthenticated,
  });

  const { data: stats } = useQuery<UserStats>({
    queryKey: ['myStats'],
    queryFn: async () => {
      const { data } = await api.get('/ranking/stats');
      return data;
    },
    enabled: isAuthenticated,
  });

  const { data: badges } = useQuery<Badge[]>({
    queryKey: ['myBadges'],
    queryFn: async () => {
      const { data } = await api.get('/ranking/badges');
      return data;
    },
    enabled: isAuthenticated,
  });

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-neutral-900">Ranking</h1>

      {/* Stats overview */}
      {stats && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard
            icon={<Star className="h-5 w-5 text-emerald-600" />}
            label="XP Total"
            value={formatNumber(stats.totalXp)}
          />
          <StatCard
            icon={<Flame className="h-5 w-5 text-orange-500" />}
            label="Sequência"
            value={`${stats.currentStreak} dias`}
          />
          <StatCard
            icon={<Trophy className="h-5 w-5 text-yellow-500" />}
            label="Rank"
            value={myRank ? `#${myRank.rank}` : '--'}
          />
          <StatCard
            icon={<Medal className="h-5 w-5 text-blue-500" />}
            label="Treinos"
            value={stats.totalWorkouts.toString()}
          />
        </div>
      )}

      {/* Badges */}
      {badges && badges.length > 0 && (
        <div className="card">
          <h2 className="mb-3 text-sm font-semibold text-neutral-700">
            Conquistas
          </h2>
          <div className="flex flex-wrap gap-3">
            {badges.map((badge) => (
              <div
                key={badge.id}
                className="flex flex-col items-center gap-1 rounded-lg bg-neutral-50 p-3 text-center"
                title={badge.description}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 text-lg">
                  {badge.iconUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={badge.iconUrl}
                      alt={badge.name}
                      className="h-6 w-6"
                    />
                  ) : (
                    '🏆'
                  )}
                </div>
                <span className="text-xs font-medium text-neutral-700">
                  {badge.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Leaderboard tabs */}
      <div className="flex gap-2 rounded-lg bg-neutral-100 p-1">
        <button
          onClick={() => setTab('global')}
          className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
            tab === 'global'
              ? 'bg-white text-neutral-900 shadow-sm'
              : 'text-neutral-500 hover:text-neutral-700'
          }`}
        >
          <Trophy className="mr-1.5 inline h-4 w-4" />
          Global
        </button>
        <button
          onClick={() => setTab('friends')}
          className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
            tab === 'friends'
              ? 'bg-white text-neutral-900 shadow-sm'
              : 'text-neutral-500 hover:text-neutral-700'
          }`}
        >
          <Users className="mr-1.5 inline h-4 w-4" />
          Amigos
        </button>
      </div>

      {/* Leaderboard */}
      {loadingBoard ? (
        <LoadingSpinner />
      ) : (
        <div className="divide-y divide-neutral-100 rounded-xl border border-neutral-200 bg-white">
          {(!leaderboard || leaderboard.length === 0) && (
            <p className="p-6 text-center text-sm text-neutral-500">
              {tab === 'friends'
                ? 'Siga amigos para vê-los aqui!'
                : 'Nenhum dado disponível.'}
            </p>
          )}
          {leaderboard?.map((entry) => {
            const isMe = entry.userId === user?.id;
            return (
              <Link
                key={entry.userId}
                href={`/profile/${entry.user.username}`}
                className={`flex items-center gap-3 p-4 transition-colors hover:bg-neutral-50 ${
                  isMe ? 'bg-emerald-50/50' : ''
                }`}
              >
                <div className="flex h-8 w-8 items-center justify-center">
                  {rankIcons[entry.rank] ?? (
                    <span className="text-sm font-bold text-neutral-500">
                      {entry.rank}
                    </span>
                  )}
                </div>
                <Avatar
                  src={entry.user.avatarUrl}
                  alt={entry.user.displayName}
                />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-neutral-900">
                    {entry.user.displayName}
                    {isMe && (
                      <span className="ml-1.5 text-xs font-normal text-emerald-600">
                        (você)
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-neutral-500">
                    @{entry.user.username}
                  </p>
                </div>
                <p className="text-sm font-bold text-emerald-600">
                  {formatNumber(entry.xp)} XP
                </p>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="card flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-neutral-100">
        {icon}
      </div>
      <div>
        <p className="text-lg font-bold text-neutral-900">{value}</p>
        <p className="text-xs text-neutral-500">{label}</p>
      </div>
    </div>
  );
}
