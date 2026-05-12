'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '@/shared/lib/api-client';
import { ShelfItem, ShelfType } from '@/entities/shelf/model/types';

interface ApiShelfItem {
  id: string;
  bookId: string;
  userId: string;
  shelfType: ShelfType;
  addedAt: string;
  finishedAt?: string | null;
  book?: {
    id: string;
    title: string;
    author: string;
    coverUrl: string;
    genre: string;
    pageCount: number;
    publishedYear: number;
    rating: number;
    ratingCount: number;
    createdAt: string;
  } | null;
}

function mapApiToShelfItem(item: ApiShelfItem): ShelfItem {
  return {
    id: item.id,
    bookId: item.bookId,
    shelfType: item.shelfType,
    addedAt: item.addedAt,
    finishedAt: item.finishedAt || undefined,
    bookTitle: item.book?.title || 'Unknown',
    bookAuthor: item.book?.author || 'Unknown',
    bookCoverUrl: item.book?.coverUrl || '',
    bookGenre: item.book?.genre || '',
    bookPageCount: item.book?.pageCount || 0,
  };
}

export function useShelves() {
  return useQuery<{ read: ShelfItem[]; reading: ShelfItem[]; wishlist: ShelfItem[] }>({
    queryKey: ['shelves'],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiShelfItem[]>('/shelves');
      
      const grouped: { read: ShelfItem[]; reading: ShelfItem[]; wishlist: ShelfItem[] } = {
        read: [],
        reading: [],
        wishlist: [],
      };

      data.forEach((item) => {
        const mapped = mapApiToShelfItem(item);
        if (grouped[item.shelfType]) {
          grouped[item.shelfType].push(mapped);
        }
      });

      return grouped;
    },
    staleTime: 1000 * 60 * 2,
  });
}

export function useAddToShelf() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: { bookId: string; shelfType: ShelfType }) => {
      const response = await apiClient.post('/shelves', {
        book_id: data.bookId,
        shelf_type: data.shelfType,
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shelves'] });
    },
  });
}

export function useUpdateShelf() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: { shelfId: string; shelfType: ShelfType }) => {
      const response = await apiClient.put(`/shelves/${data.shelfId}`, {
        shelf_type: data.shelfType,
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shelves'] });
    },
  });
}

export function useRemoveFromShelf() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (shelfId: string) => {
      await apiClient.delete(`/shelves/${shelfId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shelves'] });
    },
  });
}
