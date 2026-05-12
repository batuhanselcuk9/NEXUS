'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  User,
  BookOpen,
  Clock,
  Heart,
  TrendingUp,
  Flame,
  Star,
  Edit,
  Settings,
  BarChart3,
  MessageCircle,
  Users,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useAuth } from '@/app/providers/AuthProvider';
import { BookCard } from '@/entities/book/ui/BookCard';
import { useBooks } from '@/entities/book/api/useBooks';
import { useShelves } from '@/entities/shelf/api/useShelves';
import { useFriendsList } from '@/features/friends/api/useFriends';
import { ProfileEditDialog } from '@/features/profile/ui/ProfileEditDialog';

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

export default function ProfilePage() {
  const { user } = useAuth();
  const { data } = useBooks({ limit: 4 });
  const { data: friends = [] } = useFriendsList();
  const { data: shelves } = useShelves();
  const favoriteBooks = data?.items || [];

  const readCount = shelves?.read?.length || 0;
  const readingCount = shelves?.reading?.length || 0;
  const wishlistCount = shelves?.wishlist?.length || 0;
  const totalBooks = readCount + readingCount + wishlistCount;

  const stats = [
    { label: 'Okunan Kitap', value: readCount.toString(), icon: BookOpen, color: 'text-nexus-indigo', bg: 'bg-nexus-indigo/10' },
    { label: 'Şu An Okunan', value: readingCount.toString(), icon: Clock, color: 'text-nexus-amber', bg: 'bg-nexus-amber/10' },
    { label: 'İstek Listesi', value: wishlistCount.toString(), icon: Heart, color: 'text-pink-500', bg: 'bg-pink-500/10' },
    { label: 'Okuma Serisi', value: '12 gün', icon: Flame, color: 'text-orange-500', bg: 'bg-orange-500/10' },
    { label: 'Ort. Puan', value: '4.3', icon: Star, color: 'text-yellow-500', bg: 'bg-yellow-500/10' },
    { label: 'Bu Ay Okunan', value: `${readCount * 250} sayfa`, icon: TrendingUp, color: 'text-nexus-emerald', bg: 'bg-nexus-emerald/10' },
  ];

  return (
    <motion.div
      className="max-w-4xl mx-auto space-y-6"
      variants={containerVariants}
      initial="hidden"
      animate="show"
    >
      {/* Profile Header */}
      <motion.div variants={itemVariants}>
        <Card className="relative overflow-hidden border-border/50 noise-overlay">
          {/* Animated banner */}
          <div className="h-36 bg-gradient-to-br from-primary/20 via-accent/10 to-nexus-emerald/10 relative">
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-primary/10 rounded-full blur-3xl animate-float" />
            <div className="absolute -bottom-10 left-20 w-32 h-32 bg-accent/10 rounded-full blur-2xl animate-float" style={{ animationDelay: '3s' }} />
          </div>
          <div className="px-6 pb-6 relative z-10">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4 -mt-12">
              <Avatar className="w-24 h-24 border-4 border-card shadow-xl ring-2 ring-primary/20">
                <AvatarFallback className="text-2xl bg-gradient-to-br from-primary to-accent text-primary-foreground font-bold">
                  {user?.firstName?.[0] || 'N'}{user?.lastName?.[0] || 'R'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <h1 className="text-xl font-bold">
                  {user?.firstName || 'NexusReads'} {user?.lastName || 'Kullanıcı'}
                </h1>
                <p className="text-sm text-muted-foreground">@{user?.username || 'reader'}</p>
                <div className="flex items-center gap-3 mt-2">
                  <Badge variant="outline" className="gap-1 text-xs">
                    <Users className="w-3 h-3" />
                    {friends.length} Arkadaş
                  </Badge>
                  <Badge variant="outline" className="gap-1 text-xs">
                    <BookOpen className="w-3 h-3" />
                    {totalBooks} Kitap
                  </Badge>
                  <Badge variant="outline" className="gap-1 text-xs">
                    <MessageCircle className="w-3 h-3" />
                    Aktif
                  </Badge>
                </div>
              </div>
              <div className="flex gap-2 self-start">
                <ProfileEditDialog>
                  <Button variant="outline" size="sm" className="gap-1.5">
                    <Edit className="w-3.5 h-3.5" />
                    Profili Düzenle
                  </Button>
                </ProfileEditDialog>
                <Button variant="ghost" size="icon" className="h-9 w-9" asChild>
                  <Link href="/settings">
                    <Settings className="w-4 h-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* Stats Grid */}
      <motion.div variants={itemVariants} className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {stats.map((stat) => (
          <motion.div
            key={stat.label}
            whileHover={{ scale: 1.03, y: -2 }}
            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          >
            <Card className="p-4 border-border/50 card-hover">
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-xl ${stat.bg}`}>
                  <stat.icon className={`w-5 h-5 ${stat.color}`} />
                </div>
                <div>
                  <p className="text-lg font-bold">{stat.value}</p>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                </div>
              </div>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* Reading Progress */}
      <motion.div variants={itemVariants}>
        <Card className="p-6 border-border/50">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-5 h-5 text-primary" />
            <h2 className="font-bold">Aylık Okuma Hedefi</h2>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Bu ay okunan</span>
              <span className="font-semibold">3 / 5 kitap</span>
            </div>
            <div className="w-full h-3 bg-muted rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: '60%' }}
                transition={{ duration: 1.2, delay: 0.5, ease: 'easeOut' }}
                className="h-full bg-gradient-to-r from-primary to-nexus-emerald rounded-full relative"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-[shimmer_2s_infinite]" />
              </motion.div>
            </div>
            <div className="flex gap-2 text-xs text-muted-foreground">
              <Badge variant="outline" className="text-[10px]">📖 847 sayfa</Badge>
              <Badge variant="outline" className="text-[10px]">⏱️ ~12 saat</Badge>
              <Badge variant="outline" className="text-[10px]">🔥 12 gün seri</Badge>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* Favorite Books */}
      <motion.div variants={itemVariants}>
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
          <Star className="w-5 h-5 text-yellow-500 fill-current" />
          Favori Kitaplar
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {favoriteBooks.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
