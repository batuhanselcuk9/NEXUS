'use client';

import { useTranslations } from 'next-intl';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, SlidersHorizontal, X, BookOpen, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { BookCard } from '@/entities/book/ui/BookCard';
import { useBooks } from '@/entities/book/api/useBooks';
import { useDebounce } from '@/shared/hooks/useDebounce';
import { GENRE_LABELS, Genre, Book } from '@/entities/book/model/types';
import { BookPreviewModal } from '@/features/book-preview-modal/ui/BookPreviewModal';
import { useState, useMemo, useCallback } from 'react';

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.04 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

export default function LibraryPage() {
  const t = useTranslations('library');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenres, setSelectedGenres] = useState<Genre[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);

  // Debounced search to avoid re-render on every keystroke
  const debouncedSearch = useDebounce(searchQuery, 300);

  // Fetch books from API with debounced search
  const { data, isLoading, isError } = useBooks({
    search: debouncedSearch || undefined,
    genre: selectedGenres.length === 1 ? selectedGenres[0] : undefined,
    limit: 50,
  });

  // Toggle genre filter - stable with useCallback
  const toggleGenre = useCallback((genre: Genre) => {
    setSelectedGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
    );
  }, []);

  // Clear all filters
  const clearFilters = useCallback(() => {
    setSearchQuery('');
    setSelectedGenres([]);
  }, []);

  // Client-side multi-genre filtering (API supports single genre, we handle multiple locally)
  const filteredBooks = useMemo(() => {
    const items = data?.items || [];
    if (selectedGenres.length <= 1) return items;
    return items.filter((book) => selectedGenres.includes(book.genre as Genre));
  }, [data?.items, selectedGenres]);

  const locale = typeof document !== 'undefined'
    ? (document.cookie.split('; ').find(row => row.startsWith('NEXT_LOCALE='))?.split('=')[1] || 'tr') as 'tr' | 'en'
    : 'tr';

  const activeFilterCount = selectedGenres.length + (debouncedSearch ? 1 : 0);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-primary" />
            {t('title')}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {isLoading ? '...' : `${filteredBooks.length} ${locale === 'tr' ? 'kitap' : 'books'}`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Search Input */}
          <div className="relative flex-1 md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder={t('searchPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-9 bg-muted/50 border-transparent focus:border-primary/30 focus:bg-background"
              id="library-search"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter toggle */}
          <Button
            variant={showFilters ? 'default' : 'outline'}
            size="icon"
            onClick={() => setShowFilters(!showFilters)}
            className="relative"
            id="filter-toggle"
          >
            <SlidersHorizontal className="w-4 h-4" />
            {activeFilterCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-nexus-amber text-[10px] font-bold rounded-full flex items-center justify-center text-white">
                {activeFilterCount}
              </span>
            )}
          </Button>
        </div>
      </motion.div>

      {/* Genre Filters */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            <div className="flex flex-wrap gap-2 p-4 rounded-xl bg-muted/30 border border-border/50">
              <span className="text-sm font-medium text-muted-foreground mr-2 self-center">
                {t('genre')}:
              </span>
              {(Object.keys(GENRE_LABELS) as Genre[]).map((genre) => (
                <Badge
                  key={genre}
                  variant={selectedGenres.includes(genre) ? 'default' : 'outline'}
                  className="cursor-pointer hover:opacity-80 transition-opacity"
                  onClick={() => toggleGenre(genre)}
                >
                  {GENRE_LABELS[genre][locale]}
                </Badge>
              ))}
              {activeFilterCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearFilters}
                  className="text-xs text-destructive ml-auto"
                >
                  <X className="w-3 h-3 mr-1" />
                  {locale === 'tr' ? 'Temizle' : 'Clear'}
                </Button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      )}

      {/* Error State */}
      {isError && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-lg font-medium text-destructive">
            {locale === 'tr' ? 'Kitaplar yüklenirken hata oluştu' : 'Error loading books'}
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            {locale === 'tr' ? 'Backend sunucusunun çalıştığından emin olun' : 'Make sure the backend server is running'}
          </p>
        </div>
      )}

      {/* Book Grid */}
      {!isLoading && !isError && filteredBooks.length > 0 && (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 md:gap-4"
        >
          {filteredBooks.map((book) => (
            <motion.div key={book.id} variants={itemVariants}>
              <BookCard book={book} onPress={setSelectedBook} />
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* No Results */}
      {!isLoading && !isError && filteredBooks.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center py-20 text-center"
        >
          <div className="p-4 rounded-full bg-muted/50 mb-4">
            <Search className="w-8 h-8 text-muted-foreground" />
          </div>
          <p className="text-lg font-medium">{t('noResults')}</p>
          <p className="text-sm text-muted-foreground mt-1">
            {locale === 'tr' ? 'Farklı anahtar kelimeler deneyin' : 'Try different keywords'}
          </p>
          <Button variant="outline" onClick={clearFilters} className="mt-4">
            {locale === 'tr' ? 'Filtreleri Temizle' : 'Clear Filters'}
          </Button>
        </motion.div>
      )}

      {/* Book Preview Modal (rendered via Portal) */}
      <BookPreviewModal
        book={selectedBook}
        onClose={() => setSelectedBook(null)}
      />
    </div>
  );
}
