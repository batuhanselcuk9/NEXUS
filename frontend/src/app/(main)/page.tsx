'use client';

import { useTranslations } from 'next-intl';
import { motion, Variants } from 'framer-motion';
import {
  BookOpen,
  TrendingUp,
  Clock,
  Flame,
  Sparkles,
  ArrowRight,
  Bot,
  MessageCircle,
  Loader2,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { BookCard } from '@/entities/book/ui/BookCard';
import { useBooks } from '@/entities/book/api/useBooks';
import { useShelves } from '@/entities/shelf/api/useShelves';
import { useAuth } from '@/app/providers/AuthProvider';
import Link from 'next/link';
import { useState } from 'react';
import { Book } from '@/entities/book/model/types';

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
};

export default function HomePage() {
  const t = useTranslations('home');
  const tNav = useTranslations('nav');
  const tCommon = useTranslations('common');
  const { user } = useAuth();
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);

  // Fetch books from API
  const { data, isLoading } = useBooks({ limit: 12 });
  const allBooks = data?.items || [];
  
  // Fetch dynamic shelves data
  const { data: shelves } = useShelves();
  const readCount = shelves?.read?.length || 0;
  const readingCount = shelves?.reading?.length || 0;

  const trendingBooks = allBooks.slice(0, 6);
  const recommendedBooks = allBooks.slice(Math.min(6, allBooks.length));
  const continueReadingBooks = allBooks.slice(2, 5);

  const stats = [
    {
      label: t('booksRead'),
      value: readCount.toString(),
      icon: BookOpen,
      color: 'text-nexus-indigo',
      bg: 'bg-nexus-indigo/10',
    },
    {
      label: t('currentlyReading'),
      value: readingCount.toString(),
      icon: Clock,
      color: 'text-nexus-amber',
      bg: 'bg-nexus-amber/10',
    },
    {
      label: t('pagesThisMonth'),
      value: `${readCount * 250}`,
      icon: TrendingUp,
      color: 'text-nexus-emerald',
      bg: 'bg-nexus-emerald/10',
    },
    {
      label: t('readingStreak'),
      value: '12',
      icon: Flame,
      color: 'text-orange-500',
      bg: 'bg-orange-500/10',
    },
  ];

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-8 max-w-7xl mx-auto"
    >
      {/* Welcome Banner */}
      <motion.div variants={itemVariants}>
        <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-primary/10 via-accent/5 to-nexus-emerald/5 p-6 md:p-8 noise-overlay">
          <div className="relative z-10">
            <h1 className="text-2xl md:text-3xl font-bold">
              {t('welcome')}, <span className="text-gradient">{user?.firstName || 'Okur'}</span> 👋
            </h1>
            <p className="text-muted-foreground mt-1 max-w-lg">
              {t('recommendations')}
            </p>
            <div className="flex gap-3 mt-4">
              <Button asChild className="gap-2 shadow-lg shadow-primary/25 animate-pulse-glow">
                <Link href="/librarian">
                  <Bot className="w-4 h-4" />
                  {tNav('librarian')}
                </Link>
              </Button>
              <Button variant="outline" asChild className="gap-2 backdrop-blur-sm">
                <Link href="/library">
                  <BookOpen className="w-4 h-4" />
                  {tNav('library')}
                </Link>
              </Button>
            </div>
          </div>
          {/* Animated decorative blobs */}
          <div className="absolute -top-20 -right-20 w-60 h-60 bg-primary/8 rounded-full blur-3xl animate-float" />
          <div className="absolute -bottom-10 right-20 w-40 h-40 bg-accent/10 rounded-full blur-2xl animate-float" style={{ animationDelay: '2s' }} />
          <div className="absolute top-10 right-1/3 w-20 h-20 bg-nexus-emerald/8 rounded-full blur-2xl animate-float" style={{ animationDelay: '4s' }} />
        </Card>
      </motion.div>

      {/* Stats Grid */}
      <motion.div variants={itemVariants} className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            whileHover={{ scale: 1.03, y: -2 }}
            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          >
            <Card className="p-4 border-border/50 card-hover">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl ${stat.bg}`}>
                  <stat.icon className={`w-5 h-5 ${stat.color}`} />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                </div>
              </div>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* Continue Reading */}
      <motion.section variants={itemVariants}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-nexus-amber" />
            <h2 className="text-lg font-bold">{t('continueReading')}</h2>
          </div>
          <Button variant="ghost" size="sm" className="gap-1 text-muted-foreground" asChild>
            <Link href="/shelves">
              {tCommon('seeAll')}
              <ArrowRight className="w-3 h-3" />
            </Link>
          </Button>
        </div>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {continueReadingBooks.map((book) => (
              <Card key={book.id} className="flex items-center gap-4 p-4 border-border/50 hover:shadow-md transition-shadow">
                <div className={`w-16 h-20 rounded-lg bg-gradient-to-br flex-shrink-0 flex items-center justify-center shadow-md ${
                  ['from-indigo-600 to-purple-600', 'from-emerald-600 to-teal-600', 'from-amber-600 to-orange-600'][Math.abs(book.id.charCodeAt(0)) % 3]
                }`}>
                  <BookOpen className="w-6 h-6 text-white/40" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{book.title}</p>
                  <p className="text-xs text-muted-foreground">{book.author}</p>
                  <div className="mt-2">
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                      <span>{Math.floor(Math.random() * 70 + 20)}%</span>
                      <span>{Math.floor(Math.random() * 200 + 50)}/{book.pageCount}</span>
                    </div>
                    <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-primary to-nexus-emerald rounded-full transition-all duration-500"
                        style={{ width: `${Math.floor(Math.random() * 70 + 20)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </motion.section>

      {/* AI Recommendations */}
      <motion.section variants={itemVariants}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-bold">{t('recommendations')}</h2>
            <Badge variant="secondary" className="text-[10px] bg-primary/10 text-primary border-primary/20">
              AI
            </Badge>
          </div>
          <Button variant="ghost" size="sm" className="gap-1 text-muted-foreground" asChild>
            <Link href="/librarian">
              {tCommon('seeAll')}
              <ArrowRight className="w-3 h-3" />
            </Link>
          </Button>
        </div>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4">
            {recommendedBooks.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                onPress={setSelectedBook}
              />
            ))}
          </div>
        )}
      </motion.section>

      {/* Trending */}
      <motion.section variants={itemVariants}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-nexus-emerald" />
            <h2 className="text-lg font-bold">{t('trending')}</h2>
          </div>
          <Button variant="ghost" size="sm" className="gap-1 text-muted-foreground" asChild>
            <Link href="/library">
              {tCommon('seeAll')}
              <ArrowRight className="w-3 h-3" />
            </Link>
          </Button>
        </div>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {trendingBooks.slice(0, 3).map((book) => (
              <BookCard
                key={book.id}
                book={book}
                variant="featured"
                onPress={setSelectedBook}
              />
            ))}
          </div>
        )}
      </motion.section>

      {/* Quick Actions Footer */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-8">
        <Card className="p-5 border-border/50 hover:shadow-md transition-shadow group cursor-pointer" onClick={() => {}}>
          <Link href="/librarian" className="flex items-center gap-4">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-primary/20 to-accent/20 group-hover:from-primary/30 group-hover:to-accent/30 transition-colors">
              <Bot className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold">{tNav('librarian')}</h3>
              <p className="text-sm text-muted-foreground">AI kütüphanecine sor</p>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground ml-auto group-hover:translate-x-1 transition-transform" />
          </Link>
        </Card>
        <Card className="p-5 border-border/50 card-hover group cursor-pointer">
          <Link href="/chat" className="flex items-center gap-4">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-nexus-emerald/20 to-cyan-500/20 group-hover:from-nexus-emerald/30 group-hover:to-cyan-500/30 transition-colors">
              <MessageCircle className="w-6 h-6 text-nexus-emerald" />
            </div>
            <div>
              <h3 className="font-semibold">{tNav('chat')}</h3>
              <p className="text-sm text-muted-foreground">Kitap kulüplerine katıl</p>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground ml-auto group-hover:translate-x-1 transition-transform" />
          </Link>
        </Card>
      </motion.div>
    </motion.div>
  );
}
