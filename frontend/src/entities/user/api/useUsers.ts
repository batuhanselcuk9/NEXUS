import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/shared/lib/api-client';
import { User } from '../model/types';

export function useUserSearch(query: string) {
  return useQuery<User[]>({
    queryKey: ['users-search', query],
    queryFn: async () => {
      if (!query || query.length < 2) return [];
      const { data } = await apiClient.get('/users/search', {
        params: { q: query },
      });
      return data;
    },
    enabled: query.length >= 2,
  });
}

export function useUserStats() {
  return useQuery({
    queryKey: ['user-stats'],
    queryFn: async () => {
      const { data } = await apiClient.get('/users/me/stats');
      return data;
    },
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (userData: Partial<User>) => {
      const { data } = await apiClient.patch('/users/me', userData);
      return data;
    },
    onSuccess: () => {
      // Typically you'd update AuthProvider context here or invalidate a me query
    },
  });
}
