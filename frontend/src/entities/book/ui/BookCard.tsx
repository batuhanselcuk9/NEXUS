'use client';

import { motion } from 'framer-motion';
import { Star, BookOpen } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Book, GENRE_LABELS } from '@/entities/book/model/types';
import { cn } from '@/lib/utils';
import React, { useState } from 'react';
import Image from 'next/image';

interface BookCardProps {
  book: Book;
  onPress?: (book: Book) => void;
  variant?: 'default' | 'compact' | 'featured';
  className?: string;
}

/** Responsive cover image with gradient fallback */
function BookCover({ book, gradient, className, iconSize = 'w-12 h-12' }: {
  book: Book;
  gradient: string;
  className?: string;
  iconSize?: string;
}) {
  const [imgError, setImgError] = useState(false);
  const hasCover = book.coverUrl && !imgError;

  // Add ?default=false to OpenLibrary URLs so they return 404 instead of a generic placeholder image
  const imageUrl = book.coverUrl?.includes('covers.openlibrary.org') && !book.coverUrl.includes('default=false')
    ? `${book.coverUrl}?default=false`
    : book.coverUrl;

  return (
    <div className={cn('relative overflow-hidden bg-gradient-to-br', gradient, className)}>
      {hasCover ? (
        <Image
          src={imageUrl as string}
          alt={book.title}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          sizes="(max-width: 768px) 50vw, 25vw"
          onError={() => setImgError(true)}
        />
      ) : (
        <div className="flex items-center justify-center w-full h-full">
          <BookOpen className={cn('text-white/20', iconSize)} />
        </div>
      )}
    </div>
  );
}

function BookCardComponent({ book, onPress, variant = 'default', className }: BookCardProps) {
  const genreLabel = GENRE_LABELS[book.genre];
  const locale = typeof document !== 'undefined'
    ? (document.cookie.split('; ').find(row => row.startsWith('NEXT_LOCALE='))?.split('=')[1] || 'tr')
    : 'tr';

  // Generate a consistent gradient from the book id
  const gradients = [
    'from-indigo-600 via-purple-600 to-pink-500',
    'from-emerald-600 via-teal-600 to-cyan-500',
    'from-amber-600 via-orange-600 to-red-500',
    'from-blue-600 via-indigo-600 to-violet-500',
    'from-rose-600 via-pink-600 to-fuchsia-500',
    'from-teal-600 via-cyan-600 to-blue-500',
    'from-violet-600 via-purple-600 to-indigo-500',
    'from-orange-600 via-red-600 to-rose-500',
  ];
  const gradientIndex = parseInt(book.id, 10) % gradients.length;
  const gradient = gradients[isNaN(gradientIndex) ? 0 : gradientIndex];

  if (variant === 'compact') {
    return (
      <motion.div
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className={cn('cursor-pointer', className)}
        onClick={() => onPress?.(book)}
      >
        <Card className="flex items-center gap-3 p-3 hover:shadow-md transition-shadow duration-200 border-border/50 group">
          <BookCover
            book={book}
            gradient={gradient}
            className="w-12 h-16 rounded-lg flex-shrink-0 shadow-md"
            iconSize="w-5 h-5"
          />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold truncate">{book.title}</p>
            <p className="text-xs text-muted-foreground truncate">{book.author}</p>
          </div>
          <div className="flex items-center gap-1 text-xs text-nexus-amber">
            <Star className="w-3 h-3 fill-current" />
            <span>{book.rating}</span>
          </div>
        </Card>
      </motion.div>
    );
  }

  if (variant === 'featured') {
    return (
      <motion.div
        whileHover={{ scale: 1.02, y: -4 }}
        whileTap={{ scale: 0.98 }}
        className={cn('cursor-pointer', className)}
        onClick={() => onPress?.(book)}
      >
        <Card className="overflow-hidden border-border/50 hover:shadow-xl hover:shadow-primary/5 transition-all duration-300 group relative">
          <BookCover
            book={book}
            gradient={gradient}
            className="h-56 w-full"
            iconSize="w-16 h-16"
          />
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-3 pointer-events-none z-10">
            <Badge variant="secondary" className="bg-white/20 text-white backdrop-blur-sm border-white/10 text-[10px]">
              {genreLabel?.[locale as 'tr' | 'en'] ?? book.genre}
            </Badge>
          </div>
          <div className="p-4">
            <h3 className="font-bold text-base line-clamp-1 group-hover:text-primary transition-colors">
              {book.title}
            </h3>
            <p className="text-sm text-muted-foreground mt-0.5">{book.author}</p>
            <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{book.description}</p>
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-border/50">
              <div className="flex items-center gap-1 text-sm text-nexus-amber">
                <Star className="w-3.5 h-3.5 fill-current" />
                <span className="font-semibold">{book.rating}</span>
                <span className="text-muted-foreground text-xs">({(book.ratingCount / 1000).toFixed(1)}k)</span>
              </div>
              <span className="text-xs text-muted-foreground">{book.pageCount} sayfa</span>
            </div>
          </div>
        </Card>
      </motion.div>
    );
  }

  // Default variant
  return (
    <motion.div
      whileHover={{ scale: 1.03, y: -6 }}
      whileTap={{ scale: 0.98 }}
      className={cn('cursor-pointer', className)}
      onClick={() => onPress?.(book)}
    >
      <Card className="overflow-hidden border-border/50 hover:shadow-xl hover:shadow-primary/5 transition-all duration-300 group h-full relative">
        <BookCover
          book={book}
          gradient={gradient}
          className="h-44 w-full"
        />
        <div className="absolute top-2 right-2 z-10">
          <Badge variant="secondary" className="bg-white/20 text-white backdrop-blur-sm border-white/10 text-[10px]">
            {genreLabel?.[locale as 'tr' | 'en'] ?? book.genre}
          </Badge>
        </div>
        <div className="p-3">
          <h3 className="font-semibold text-sm line-clamp-1 group-hover:text-primary transition-colors">
            {book.title}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">{book.author}</p>
          <div className="flex items-center gap-1 mt-2 text-xs text-nexus-amber">
            <Star className="w-3 h-3 fill-current" />
            <span className="font-semibold">{book.rating}</span>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

export const BookCard = React.memo(BookCardComponent);
