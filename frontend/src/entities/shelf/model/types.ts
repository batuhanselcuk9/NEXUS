// =====================================
// Shelf Entity Types
// =====================================

export type ShelfType = 'read' | 'reading' | 'wishlist';

export interface ShelfItem {
  id: string;
  bookId: string;
  shelfType: ShelfType;
  addedAt: string;
  finishedAt?: string;
  // Denormalized book data for display
  bookTitle: string;
  bookAuthor: string;
  bookCoverUrl: string;
  bookGenre: string;
  bookPageCount: number;
}

export interface ShelfState {
  read: ShelfItem[];
  reading: ShelfItem[];
  wishlist: ShelfItem[];
  isLoading: boolean;
  error: string | null;
}

export type ShelfAction =
  | { type: 'SET_SHELVES'; payload: { read: ShelfItem[]; reading: ShelfItem[]; wishlist: ShelfItem[] } }
  | { type: 'ADD_TO_SHELF'; payload: { item: ShelfItem; shelfType: ShelfType } }
  | { type: 'MOVE_BOOK'; payload: { itemId: string; from: ShelfType; to: ShelfType } }
  | { type: 'REMOVE_FROM_SHELF'; payload: { itemId: string; shelfType: ShelfType } }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'ROLLBACK'; payload: ShelfState };
