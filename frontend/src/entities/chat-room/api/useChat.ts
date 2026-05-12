import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/shared/lib/api-client';

export interface ChatRoomResponse {
  id: string;
  bookId: string;
  name: string;
  description: string | null;
  createdAt: string;
}

export interface MessageResponse {
  id: string;
  roomId: string;
  userId: string;
  content: string;
  isSystem: boolean;
  createdAt: string;
  username: string | null;
  avatarUrl: string | null;
}

export function useChatRooms() {
  return useQuery<ChatRoomResponse[]>({
    queryKey: ['chat-rooms'],
    queryFn: async () => {
      const { data } = await apiClient.get('/chat/rooms');
      return data;
    },
  });
}

export function useRoomMessages(roomId: string | null, limit = 50) {
  return useQuery<MessageResponse[]>({
    queryKey: ['room-messages', roomId, limit],
    queryFn: async () => {
      const { data } = await apiClient.get(`/chat/rooms/${roomId}/messages`, {
        params: { limit },
      });
      return data;
    },
    enabled: !!roomId,
  });
}
