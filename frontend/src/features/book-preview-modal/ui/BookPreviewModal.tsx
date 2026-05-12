'use client';

import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Star, BookOpen, Clock, Sparkles } from 'lucide-react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Book, GENRE_LABELS } from '@/entities/book/model/types';
import { useEffect, useCallback } from 'react';
import { useAddToShelf } from '@/entities/shelf/api/useShelves';
import { useToast } from '@/components/ui/use-toast';

interface BookPreviewModalProps {
  book: Book | null;
  onClose: () => void;
}

/**
 * Book Preview Modal - Uses React Portals to render outside root DOM hierarchy.
 * This avoids z-index stacking context issues with the sidebar/header.
 */
export function BookPreviewModal({ book, onClose }: BookPreviewModalProps) {
  // Close on Escape key
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    },
    [onClose]
  );

  useEffect(() => {
    if (book) {
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [book, handleKeyDown]);

  const { toast } = useToast();
  const { mutate: addToShelf, isPending: isAdding } = useAddToShelf();

  const handleAddToShelf = (shelfType: 'reading' | 'wishlist' | 'read') => {
    if (!book) return;
    
    addToShelf(
      { bookId: book.id, shelfType },
      {
        onSuccess: () => {
          let shelfName = '';
          if (locale === 'tr') {
            shelfName = shelfType === 'reading' ? 'Şu An Okuyorum' : shelfType === 'read' ? 'Okuduklarım' : 'İstek Listesi';
          } else {
            shelfName = shelfType === 'reading' ? 'Reading' : shelfType === 'read' ? 'Read' : 'Wishlist';
          }

          toast({
            title: locale === 'tr' ? 'Başarılı!' : 'Success!',
            description: locale === 'tr' ? `${book.title} "${shelfName}" rafına eklendi.` : `${book.title} added to "${shelfName}".`,
          });
          onClose(); // Optional: close modal after adding
        },
        onError: () => {
          toast({
            title: locale === 'tr' ? 'Hata!' : 'Error!',
            description: locale === 'tr' ? 'Kitap rafa eklenemedi.' : 'Failed to add book to shelf.',
            variant: 'destructive',
          });
        }
      }
    );
  };

  if (typeof window === 'undefined') return null;

  const locale = document.cookie
    .split('; ')
    .find((row) => row.startsWith('NEXT_LOCALE='))
    ?.split('=')[1] as 'tr' | 'en' || 'tr';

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

  // Render modal into document.body via Portal
  return createPortal(
    <AnimatePresence>
      {book && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', stiffness: 350, damping: 30 }}
            className="fixed z-[101] inset-4 md:inset-auto md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-full md:max-w-lg md:max-h-[85vh] overflow-y-auto rounded-2xl bg-card shadow-2xl border border-border/50"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Cover */}
            <div className={`h-64 bg-gradient-to-br ${gradients[parseInt(book.id.slice(0,8), 16) % gradients.length] || gradients[0]} relative`}>
              {book.coverUrl ? (
                <Image
                  src={book.coverUrl}
                  alt={book.title}
                  fill
                  className="object-cover opacity-90 mix-blend-overlay"
                  sizes="(max-width: 768px) 100vw, 500px"
                  priority
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                  <BookOpen className="w-16 h-16 text-white/20" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-card via-card/50 to-transparent" />
              <Button
                variant="ghost"
                size="icon"
                onClick={onClose}
                className="absolute top-3 right-3 text-white/80 hover:text-white hover:bg-white/20 rounded-full"
                id="modal-close"
              >
                <X className="w-5 h-5" />
              </Button>
            </div>

            {/* Content */}
            <div className="p-6 -mt-8 relative">
              <Badge variant="secondary" className="mb-3 bg-primary/10 text-primary border-primary/20">
                {GENRE_LABELS[book.genre]?.[locale] ?? book.genre}
              </Badge>

              <h2 className="text-xl font-bold">{book.title}</h2>
              <p className="text-muted-foreground mt-0.5">{book.author}</p>

              <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
                <div className="flex items-center gap-1 text-nexus-amber">
                  <Star className="w-4 h-4 fill-current" />
                  <span className="font-semibold text-foreground">{book.rating}</span>
                  <span>({(book.ratingCount / 1000).toFixed(1)}k)</span>
                </div>
                <div className="flex items-center gap-1">
                  <BookOpen className="w-4 h-4" />
                  <span>{book.pageCount} {locale === 'tr' ? 'sayfa' : 'pages'}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  <span>{book.publishedYear}</span>
                </div>
              </div>

              <Separator className="my-4" />

              {/* Description */}
              <div>
                <h3 className="text-sm font-semibold mb-2 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-primary" />
                  {locale === 'tr' ? 'Özet' : 'Summary'}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {book.description}
                </p>
              </div>

              <Separator className="my-4" />

              {/* Actions */}
              <div className="flex gap-2">
                <Button 
                  className="flex-1 gap-2 shadow-lg shadow-primary/20"
                  onClick={() => handleAddToShelf('reading')}
                  disabled={isAdding}
                >
                  {isAdding ? (
                    <div className="w-4 h-4 rounded-full border-2 border-primary-foreground border-t-transparent animate-spin" />
                  ) : <BookOpen className="w-4 h-4" />}
                  {locale === 'tr' ? 'Okumaya Başla' : 'Start Reading'}
                </Button>
                <Button 
                  variant="outline" 
                  className="gap-2"
                  onClick={() => handleAddToShelf('wishlist')}
                  disabled={isAdding}
                >
                  {locale === 'tr' ? 'Rafa Ekle (İstek)' : 'Add to Wishlist'}
                </Button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}
