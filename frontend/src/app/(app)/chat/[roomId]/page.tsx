'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Send } from 'lucide-react';
import { api } from '@/lib/api';
import { Avatar } from '@/components/ui/avatar';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { timeAgo } from '@/lib/utils';
import { useAuthStore } from '@/lib/store';
import {
  connectSocket,
  getSocket,
  joinRoom,
  leaveRoom,
  sendMessage as socketSendMessage,
  emitTyping,
} from '@/lib/socket';

interface Message {
  id: string;
  content: string;
  createdAt: string;
  senderId: string;
  sender: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string | null;
  };
}

interface RoomInfo {
  id: string;
  isGroup: boolean;
  name: string | null;
  members: {
    user: {
      id: string;
      username: string;
      displayName: string;
      avatarUrl: string | null;
    };
  }[];
}

export default function ChatRoomPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const roomId = params.roomId as string;
  const { user, accessToken } = useAuthStore();

  const [text, setText] = useState('');
  const [typingUser, setTypingUser] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeout = useRef<NodeJS.Timeout | null>(null);

  // Get room info
  const { data: room } = useQuery<RoomInfo>({
    queryKey: ['chatRoom', roomId],
    queryFn: async () => {
      const { data } = await api.get(`/chat/rooms`);
      return (data as RoomInfo[]).find((r: RoomInfo) => r.id === roomId) ?? null;
    },
    enabled: !!roomId,
  });

  // Get messages
  const { data: messages, isLoading } = useQuery<Message[]>({
    queryKey: ['chatMessages', roomId],
    queryFn: async () => {
      const { data } = await api.get(`/chat/rooms/${roomId}/messages?limit=50`);
      return (data as Message[]).reverse();
    },
    enabled: !!roomId,
    refetchInterval: false,
  });

  // Socket setup
  useEffect(() => {
    if (!accessToken || !roomId) return;

    const socket = getSocket() ?? connectSocket(accessToken);
    joinRoom(roomId);

    const handleNewMessage = (msg: Message) => {
      queryClient.setQueryData<Message[]>(
        ['chatMessages', roomId],
        (old) => [...(old ?? []), msg],
      );
      // refresh room list for last message ordering
      queryClient.invalidateQueries({ queryKey: ['chatRooms'] });
    };

    const handleTyping = (data: { userId: string; username: string }) => {
      if (data.userId !== user?.id) {
        setTypingUser(data.username);
        if (typingTimeout.current) clearTimeout(typingTimeout.current);
        typingTimeout.current = setTimeout(() => setTypingUser(null), 2000);
      }
    };

    socket.on('new_message', handleNewMessage);
    socket.on('user_typing', handleTyping);

    return () => {
      socket.off('new_message', handleNewMessage);
      socket.off('user_typing', handleTyping);
      leaveRoom(roomId);
    };
  }, [accessToken, roomId, queryClient, user?.id]);

  // Auto scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Send message mutation (also sends via socket)
  const sendMutation = useMutation({
    mutationFn: async (content: string) => {
      socketSendMessage(roomId, content);
      const { data } = await api.post(`/chat/rooms/${roomId}/messages`, {
        content,
      });
      return data;
    },
  });

  const handleSend = useCallback(() => {
    const content = text.trim();
    if (!content || sendMutation.isPending) return;
    setText('');
    sendMutation.mutate(content);
  }, [text, sendMutation]);

  const handleTypingInput = () => {
    emitTyping(roomId);
  };

  const otherMember = room?.members.find((m) => m.user.id !== user?.id)?.user;

  if (isLoading) return <LoadingSpinner />;

  return (
    <div className="flex h-[calc(100dvh-64px)] flex-col md:h-[calc(100dvh-72px)]">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-neutral-200 bg-white px-4 py-3">
        <button
          onClick={() => router.push('/chat')}
          className="text-neutral-600 hover:text-neutral-900"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <Avatar src={otherMember?.avatarUrl} alt={otherMember?.displayName} />
        <div className="flex-1">
          <p className="text-sm font-semibold text-neutral-900">
            {otherMember?.displayName ?? room?.name ?? 'Chat'}
          </p>
          {typingUser && (
            <p className="text-xs text-emerald-600">{typingUser} digitando...</p>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-neutral-50">
        {messages?.map((msg) => {
          const isMe = msg.senderId === user?.id;
          return (
            <div
              key={msg.id}
              className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
            >
              <div className="flex items-end gap-2 max-w-[75%]">
                {!isMe && (
                  <Avatar
                    src={msg.sender.avatarUrl}
                    alt={msg.sender.displayName}
                    size="sm"
                  />
                )}
                <div>
                  <div
                    className={`rounded-2xl px-4 py-2.5 text-sm ${
                      isMe
                        ? 'bg-emerald-600 text-white rounded-br-md'
                        : 'bg-white text-neutral-900 border border-neutral-200 rounded-bl-md'
                    }`}
                  >
                    {msg.content}
                  </div>
                  <p
                    className={`mt-1 text-[10px] text-neutral-400 ${
                      isMe ? 'text-right' : 'text-left'
                    }`}
                  >
                    {timeAgo(msg.createdAt)}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-neutral-200 bg-white p-3">
        <div className="flex items-center gap-2">
          <input
            type="text"
            className="input-field flex-1"
            placeholder="Mensagem..."
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              handleTypingInput();
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
          />
          <button
            onClick={handleSend}
            disabled={!text.trim() || sendMutation.isPending}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600 text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
