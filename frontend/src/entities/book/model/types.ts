// =====================================
// Book Entity Types
// =====================================

export interface Book {
  id: string;
  title: string;
  author: string;
  genre: Genre;
  description: string;
  coverUrl: string;
  isbn: string;
  isbn13?: string;
  pageCount: number;
  publishedYear: number;
  rating: number;
  ratingCount: number;
  language?: string;
  source?: string;
  googleBooksId?: string;
  openLibraryKey?: string;
  createdAt: string;
}

export interface BookDetail extends Book {
  aiSummary?: string;
  similarBooks?: BookSummary[];
  reviews?: BookReview[];
}

export interface BookSummary {
  id: string;
  title: string;
  author: string;
  coverUrl: string;
  genre: Genre;
  rating: number;
}

export interface BookReview {
  id: string;
  userId: string;
  username: string;
  avatarUrl: string;
  rating: number;
  content: string;
  createdAt: string;
}

export type Genre =
  | 'fiction'
  | 'non-fiction'
  | 'science-fiction'
  | 'fantasy'
  | 'mystery'
  | 'romance'
  | 'thriller'
  | 'horror'
  | 'biography'
  | 'history'
  | 'philosophy'
  | 'psychology'
  | 'science'
  | 'poetry'
  | 'classic'
  | 'adventure'
  | 'dystopia'
  | 'self-help'
  | 'turkish-literature';

export const GENRE_LABELS: Record<Genre, { en: string; tr: string }> = {
  'fiction': { en: 'Fiction', tr: 'Kurgu' },
  'non-fiction': { en: 'Non-Fiction', tr: 'Kurgu Dışı' },
  'science-fiction': { en: 'Science Fiction', tr: 'Bilim Kurgu' },
  'fantasy': { en: 'Fantasy', tr: 'Fantastik' },
  'mystery': { en: 'Mystery', tr: 'Gizem' },
  'romance': { en: 'Romance', tr: 'Romantik' },
  'thriller': { en: 'Thriller', tr: 'Gerilim' },
  'horror': { en: 'Horror', tr: 'Korku' },
  'biography': { en: 'Biography', tr: 'Biyografi' },
  'history': { en: 'History', tr: 'Tarih' },
  'philosophy': { en: 'Philosophy', tr: 'Felsefe' },
  'psychology': { en: 'Psychology', tr: 'Psikoloji' },
  'science': { en: 'Science', tr: 'Bilim' },
  'poetry': { en: 'Poetry', tr: 'Şiir' },
  'classic': { en: 'Classic', tr: 'Klasik' },
  'adventure': { en: 'Adventure', tr: 'Macera' },
  'dystopia': { en: 'Dystopia', tr: 'Distopya' },
  'self-help': { en: 'Self-Help', tr: 'Kişisel Gelişim' },
  'turkish-literature': { en: 'Turkish Literature', tr: 'Türk Edebiyatı' },
};
