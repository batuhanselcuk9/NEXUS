import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/shared/lib/api-client';

export interface FriendshipResponse {
  id: string;
  requesterId: string;
  addresseeId: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: string;
  updatedAt: string | null;
  requesterUsername: string | null;
  requesterAvatar: string | null;
  addresseeUsername: string | null;
  addresseeAvatar: string | null;
}

export function useFriendsList() {
  return useQuery<FriendshipResponse[]>({
    queryKey: ['friends-list'],
    queryFn: async () => {
      const { data } = await apiClient.get('/friends/list');
      return data;
    },
  });
}

export function useFriendRequests(direction: 'sent' | 'received' = 'received') {
  return useQuery<FriendshipResponse[]>({
    queryKey: ['friend-requests', direction],
    queryFn: async () => {
      const { data } = await apiClient.get('/friends/requests', {
        params: { direction },
      });
      return data;
    },
  });
}

export function useSendFriendRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (addresseeId: string) => {
      const { data } = await apiClient.post('/friends/request', { addresseeId });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friend-requests'] });
    },
  });
}

export function useRespondToRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: 'accepted' | 'rejected' }) => {
      const { data } = await apiClient.patch(`/friends/${id}`, { status });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friend-requests'] });
      queryClient.invalidateQueries({ queryKey: ['friends-list'] });
    },
  });
}

export function useRemoveFriend() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (friendshipId: string) => {
      await apiClient.delete(`/friends/${friendshipId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friends-list'] });
    },
  });
}
