'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { MessageCircle, Search } from 'lucide-react';
import { api } from '@/lib/api';
import { Avatar } from '@/components/ui/avatar';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { timeAgo } from '@/lib/utils';
import { useAuthStore } from '@/lib/store';
import { connectSocket, disconnectSocket } from '@/lib/socket';

interface ChatRoom {
  id: string;
  isGroup: boolean;
  name: string | null;
  otherUser: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string | null;
    isOnline: boolean;
  } | null;
  lastMessage: {
    id: string;
    content: string;
    createdAt: string;
    senderId: string;
  } | null;
}

export default function ChatPage() {
  const { accessToken, isAuthenticated } = useAuthStore();
  const [search, setSearch] = useState('');

  // Conectar ao WebSocket
  useEffect(() => {
    if (accessToken) {
      connectSocket(accessToken);
    }
    return () => {
      disconnectSocket();
    };
  }, [accessToken]);

  const { data: rooms, isLoading } = useQuery<ChatRoom[]>({
    queryKey: ['chatRooms'],
    queryFn: async () => {
      const { data } = await api.get('/chat/rooms');
      return data;
    },
    enabled: isAuthenticated,
  });

  if (isLoading) return <LoadingSpinner />;

  const filteredRooms = (rooms ?? []).filter((room) =>
    room.otherUser?.displayName
      .toLowerCase()
      .includes(search.toLowerCase()) ?? true,
  );

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-neutral-900">Mensagens</h1>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
        <input
          type="text"
          className="input-field pl-9"
          placeholder="Buscar conversas..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Room list */}
      {filteredRooms.length === 0 ? (
        <div className="card text-center">
          <MessageCircle className="mx-auto h-12 w-12 text-neutral-300" />
          <p className="mt-2 text-sm text-neutral-500">
            Nenhuma conversa ainda. Visite o perfil de alguém para iniciar uma!
          </p>
        </div>
      ) : (
        <div className="divide-y divide-neutral-100 rounded-xl border border-neutral-200 bg-white">
          {filteredRooms.map((room) => (
            <Link
              key={room.id}
              href={`/chat/${room.id}`}
              className="flex items-center gap-3 p-4 transition-colors hover:bg-neutral-50"
            >
              <div className="relative">
                <Avatar
                  src={room.otherUser?.avatarUrl}
                  alt={room.otherUser?.displayName}
                />
                {room.otherUser?.isOnline && (
                  <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-green-500" />
                )}
              </div>
              <div className="flex-1 truncate">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-neutral-900 truncate">
                    {room.otherUser?.displayName ?? room.name ?? 'Chat'}
                  </p>
                  {room.lastMessage && (
                    <span className="text-xs text-neutral-400">
                      {timeAgo(room.lastMessage.createdAt)}
                    </span>
                  )}
                </div>
                {room.lastMessage && (
                  <p className="text-xs text-neutral-500 truncate">
                    {room.lastMessage.content}
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
