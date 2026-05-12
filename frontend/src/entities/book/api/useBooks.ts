'use client';

import { useQuery } from '@tanstack/react-query';
import apiClient from '@/shared/lib/api-client';
import { Book } from '@/entities/book/model/types';

interface BookListResponse {
  items: Book[];
  total: number;
}

interface UseBookParams {
  search?: string;
  genre?: string;
  skip?: number;
  limit?: number;
}

export function useBooks(params: UseBookParams = {}) {
  return useQuery<BookListResponse>({
    queryKey: ['books', params],
    queryFn: async () => {
      const queryParams = new URLSearchParams();
      if (params.search) queryParams.set('search', params.search);
      if (params.genre) queryParams.set('genre', params.genre);
      if (params.skip) queryParams.set('skip', String(params.skip));
      if (params.limit) queryParams.set('limit', String(params.limit));

      const { data } = await apiClient.get<BookListResponse>(`/books?${queryParams.toString()}`);
      return data;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

export function useBook(bookId: string | null) {
  return useQuery<Book>({
    queryKey: ['book', bookId],
    queryFn: async () => {
      const { data } = await apiClient.get<Book>(`/books/${bookId}`);
      return data;
    },
    enabled: !!bookId,
  });
}

/**
 * Search for books via Google Books API + Open Library (with PostgreSQL caching).
 * Only fires when `query` has at least 2 characters.
 */
export function useExternalSearch(query: string, lang: string = 'tr') {
  return useQuery<Book[]>({
    queryKey: ['books', 'external', query, lang],
    queryFn: async () => {
      const params = new URLSearchParams({ q: query, lang, max_results: '20' });
      const { data } = await apiClient.get<Book[]>(`/books/search/external?${params.toString()}`);
      return data;
    },
    enabled: query.length >= 2,
    staleTime: 1000 * 60 * 10, // 10 minutes (already cached server-side)
  });
}

/**
 * Look up a specific book by ISBN via the backend's multi-API lookup.
 */
export function useIsbnLookup(isbn: string | null) {
  return useQuery<Book>({
    queryKey: ['book', 'isbn', isbn],
    queryFn: async () => {
      const { data } = await apiClient.get<Book>(`/books/lookup/isbn/${isbn}`);
      return data;
    },
    enabled: !!isbn && isbn.length >= 10,
    staleTime: 1000 * 60 * 30, // 30 minutes
  });
}

