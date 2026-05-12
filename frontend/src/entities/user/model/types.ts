// =====================================
// User Entity Types
// =====================================

export interface User {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl: string;
  preferredPersona: LibrarianPersona;
  preferredLocale: 'tr' | 'en';
  createdAt: string;
}

export interface UserProfile extends User {
  readingStats: ReadingStats;
  shelves: {
    read: number;
    reading: number;
    wishlist: number;
  };
  friendCount: number;
}

export interface ReadingStats {
  totalBooksRead: number;
  totalPagesRead: number;
  currentlyReading: number;
  pagesThisMonth: number;
  readingStreak: number;
  favoriteGenre: string;
  averageRating: number;
  monthlyGoal: number;
  monthlyProgress: number;
}

export type LibrarianPersona = 'academic' | 'bookworm' | 'storyteller';

export interface AuthLoginRequest {
  username: string;
  password: string;
}

export interface AuthRegisterRequest {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}
