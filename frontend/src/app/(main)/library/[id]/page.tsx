'use client';

import { use } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Clock, Star, ArrowLeft, Loader2, Share2, Heart, MessageSquare, Check } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useBook } from '@/entities/book/api/useBooks';
import { useAddToShelf } from '@/entities/shelf/api/useShelves';
import { useToast } from '@/components/ui/use-toast';
import { GENRE_LABELS } from '@/entities/book/model/types';
import { useRouter } from 'next/navigation';

export default function BookDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const { id } = resolvedParams;
  const router = useRouter();
  
  const { data: book, isLoading } = useBook(id);
  const { mutate: addToShelf, isPending: isAdding } = useAddToShelf();
  const { toast } = useToast();

  const locale = typeof document !== 'undefined' 
    ? document.cookie.split('; ').find((row) => row.startsWith('NEXT_LOCALE='))?.split('=')[1] as 'tr' | 'en' || 'tr'
    : 'tr';

  const handleAddToShelf = (shelfType: 'read' | 'reading' | 'wishlist') => {
    if (!book) return;
    
    addToShelf(
      { bookId: book.id, shelfType },
      {
        onSuccess: () => {
          toast({
            title: locale === 'tr' ? 'Başarılı!' : 'Success!',
            description: locale === 'tr' ? `${book.title} rafınıza eklendi.` : `${book.title} added to your shelf.`,
          });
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

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!book) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold mb-4">Kitap bulunamadı</h2>
        <Button onClick={() => router.back()} variant="outline">Geri Dön</Button>
      </div>
    );
  }

  const genreLabel = GENRE_LABELS[book.genre]?.[locale] ?? book.genre;

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      <Button variant="ghost" onClick={() => router.back()} className="mb-2 gap-2 text-muted-foreground hover:text-foreground">
        <ArrowLeft className="w-4 h-4" />
        {locale === 'tr' ? 'Geri Dön' : 'Go Back'}
      </Button>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Left Column: Cover & Actions */}
        <div className="space-y-6">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative aspect-[2/3] w-full max-w-sm mx-auto overflow-hidden rounded-xl shadow-2xl border border-border/50 bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center"
          >
            {book.coverUrl ? (
              <Image 
                src={book.coverUrl.includes('covers.openlibrary.org') && !book.coverUrl.includes('default=false') ? `${book.coverUrl}?default=false` : book.coverUrl}
                alt={book.title}
                fill
                className="object-cover"
                priority
                sizes="(max-width: 768px) 100vw, 33vw"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            ) : (
              <BookOpen className="w-24 h-24 text-muted-foreground/30" />
            )}
          </motion.div>

          <Card className="p-4 space-y-3">
            <Button 
              className="w-full gap-2" 
              onClick={() => handleAddToShelf('reading')}
              disabled={isAdding}
            >
              <BookOpen className="w-4 h-4" />
              {locale === 'tr' ? 'Şimdi Okumaya Başla' : 'Start Reading Now'}
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button 
                variant="outline" 
                className="gap-2"
                onClick={() => handleAddToShelf('read')}
                disabled={isAdding}
              >
                <Check className="w-4 h-4" />
                {locale === 'tr' ? 'Okudum' : 'Read'}
              </Button>
              <Button 
                variant="outline" 
                className="gap-2"
                onClick={() => handleAddToShelf('wishlist')}
                disabled={isAdding}
              >
                <Heart className="w-4 h-4" />
                {locale === 'tr' ? 'İstek' : 'Wishlist'}
              </Button>
            </div>
          </Card>
        </div>

        {/* Right Column: Details */}
        <div className="md:col-span-2 space-y-6">
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
            <div className="flex flex-wrap gap-2 mb-3">
              <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">
                {genreLabel}
              </Badge>
              {book.publishedYear && (
                <Badge variant="outline">{book.publishedYear}</Badge>
              )}
            </div>

            <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-2">{book.title}</h1>
            <p className="text-xl text-muted-foreground">{book.author}</p>

            <div className="flex flex-wrap items-center gap-6 mt-6">
              <div className="flex items-center gap-2">
                <div className="flex -space-x-1">
                  <Star className="w-5 h-5 text-nexus-amber fill-current" />
                </div>
                <div className="flex flex-col">
                  <span className="font-bold text-lg leading-none">{book.rating}</span>
                  <span className="text-xs text-muted-foreground">{(book.ratingCount / 1000).toFixed(1)}k {locale === 'tr' ? 'oy' : 'votes'}</span>
                </div>
              </div>
              <Separator orientation="vertical" className="h-10" />
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-muted-foreground" />
                <div className="flex flex-col">
                  <span className="font-bold text-lg leading-none">{book.pageCount}</span>
                  <span className="text-xs text-muted-foreground">{locale === 'tr' ? 'sayfa' : 'pages'}</span>
                </div>
              </div>
              <Separator orientation="vertical" className="h-10" />
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" className="rounded-full">
                  <Share2 className="w-5 h-5" />
                </Button>
              </div>
            </div>
          </motion.div>

          <Separator />

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="space-y-4">
            <h3 className="text-lg font-semibold">{locale === 'tr' ? 'Özet' : 'Synopsis'}</h3>
            <div className="prose prose-sm dark:prose-invert max-w-none text-muted-foreground leading-relaxed">
              {book.description ? (
                book.description.split('\n').map((paragraph, i) => (
                  <p key={i}>{paragraph}</p>
                ))
              ) : (
                <p>{locale === 'tr' ? 'Özet bulunmuyor.' : 'No synopsis available.'}</p>
              )}
            </div>
          </motion.div>

          <Separator />

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-primary" />
                {locale === 'tr' ? 'Topluluk Yorumları' : 'Community Reviews'}
              </h3>
              <Button variant="outline" size="sm">{locale === 'tr' ? 'Yorum Yaz' : 'Write a Review'}</Button>
            </div>
            
            <div className="grid gap-4">
              {/* Mock Reviews */}
              <Card className="p-4 border-border/50">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white text-xs font-bold">
                      A
                    </div>
                    <div>
                      <p className="font-semibold text-sm">ahmet_okur</p>
                      <p className="text-xs text-muted-foreground">2 gün önce</p>
                    </div>
                  </div>
                  <div className="flex gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} className="w-3 h-3 text-nexus-amber fill-current" />
                    ))}
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">Mükemmel bir kitap! Kesinlikle okunmalı. Olay örgüsü harikaydı.</p>
              </Card>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
