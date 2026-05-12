'use client';

import { useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import {
  Users,
  UserPlus,
  BookOpen,
  Check,
  X,
  Gift,
  Clock,
  Star,
  Loader2,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { useAuth } from '@/app/providers/AuthProvider';
import {
  useFriendsList,
  useFriendRequests,
  useRespondToRequest,
  useRemoveFriend,
  FriendshipResponse,
} from '@/features/friends/api/useFriends';
import { UserSearchDialog } from '@/features/friends/ui/UserSearchDialog';

const FRIEND_COLORS = [
  'from-blue-500 to-indigo-500',
  'from-emerald-500 to-teal-500',
  'from-amber-500 to-orange-500',
  'from-pink-500 to-rose-500',
  'from-violet-500 to-purple-500',
];

// Mock activity data (will be replaced with real API later)
const MOCK_ACTIVITY = [
  { id: 'a1', username: 'kitapkurdu42', action: 'finished', book: 'Cesur Yeni Dünya', time: '2 saat önce' },
  { id: 'a2', username: 'edebiyatsever', action: 'started', book: 'Kürk Mantolu Madonna', time: '4 saat önce' },
  { id: 'a3', username: 'kumgezgini', action: 'reviewed', book: 'Küçük Prens', rating: 5, time: '6 saat önce' },
  { id: 'a4', username: 'felsefeci_ali', action: 'recommended', book: 'Düşüncenin Gücü', to: 'sana', time: '1 gün önce' },
];

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.06 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 15 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

export default function FriendsPage() {
  const t = useTranslations('friends');
  const { user } = useAuth();

  // Real API data
  const { data: friends = [], isLoading: isLoadingFriends } = useFriendsList();
  const { data: requests = [], isLoading: isLoadingRequests } = useFriendRequests('received');
  const respondMutation = useRespondToRequest();
  const removeMutation = useRemoveFriend();

  const handleAccept = (id: string) => {
    respondMutation.mutate({ id, status: 'accepted' });
  };

  const handleReject = (id: string) => {
    respondMutation.mutate({ id, status: 'rejected' });
  };

  /** Get the "other" user's info from a friendship record */
  const getOtherUser = (f: FriendshipResponse) => {
    const isRequester = f.requesterId === user?.id;
    return {
      username: isRequester ? f.addresseeUsername : f.requesterUsername,
      avatar: isRequester ? f.addresseeAvatar : f.requesterAvatar,
      initial: (isRequester ? f.addresseeUsername : f.requesterUsername)?.[0]?.toUpperCase() || '?',
    };
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Users className="w-6 h-6 text-primary" />
            {t('title')}
          </h1>
          <UserSearchDialog>
            <Button size="sm" className="gap-1.5">
              <UserPlus className="w-4 h-4" />
              {t('addFriend')}
            </Button>
          </UserSearchDialog>
        </div>
      </motion.div>

      <Tabs defaultValue="friends" className="w-full">
        <TabsList className="w-full grid grid-cols-3 h-11">
          <TabsTrigger value="friends" className="gap-1.5">
            <Users className="w-4 h-4" />
            {t('title')}
            <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">{friends.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="requests" className="gap-1.5">
            <UserPlus className="w-4 h-4" />
            {t('requests')}
            <Badge variant="secondary" className="h-5 px-1.5 text-[10px] bg-nexus-amber/20 text-nexus-amber">{requests.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="activity" className="gap-1.5">
            <Clock className="w-4 h-4" />
            {t('activity')}
          </TabsTrigger>
        </TabsList>

        {/* Friends List */}
        <TabsContent value="friends" className="mt-4">
          <div className="mb-4">
            <Input placeholder={t('searchPlaceholder')} className="bg-muted/50 border-transparent" />
          </div>
          {isLoadingFriends ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : friends.length === 0 ? (
            <Card className="p-8 text-center border-border/50">
              <div className="p-4 rounded-full bg-primary/5 w-fit mx-auto mb-4">
                <Users className="w-8 h-8 text-primary/40" />
              </div>
              <p className="text-muted-foreground">Henüz arkadaşın yok</p>
              <p className="text-xs text-muted-foreground mt-1">Kitap severlerle bağlantı kur!</p>
            </Card>
          ) : (
            <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-3">
              {friends.map((f, idx) => {
                const other = getOtherUser(f);
                return (
                  <motion.div key={f.id} variants={itemVariants}>
                    <Card className="flex items-center gap-4 p-4 border-border/50 hover:shadow-md transition-shadow">
                      <Avatar className="w-11 h-11">
                        <AvatarFallback className={cn('text-sm text-white bg-gradient-to-br', FRIEND_COLORS[idx % FRIEND_COLORS.length])}>
                          {other.initial}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm">@{other.username}</p>
                        <p className="text-xs text-muted-foreground">Arkadaş</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" className="gap-1 text-xs">
                          <Gift className="w-3 h-3" />
                          {t('recommend')}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-xs text-destructive"
                          onClick={() => removeMutation.mutate(f.id)}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </TabsContent>

        {/* Friend Requests */}
        <TabsContent value="requests" className="mt-4">
          {isLoadingRequests ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : requests.length === 0 ? (
            <Card className="p-8 text-center border-border/50">
              <div className="p-4 rounded-full bg-nexus-amber/5 w-fit mx-auto mb-4">
                <UserPlus className="w-8 h-8 text-nexus-amber/40" />
              </div>
              <p className="text-muted-foreground">Bekleyen istek yok</p>
            </Card>
          ) : (
            <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-3">
              {requests.map((req, idx) => (
                <motion.div key={req.id} variants={itemVariants}>
                  <Card className="flex items-center gap-4 p-4 border-border/50">
                    <Avatar className="w-11 h-11">
                      <AvatarFallback className={cn('text-sm text-white bg-gradient-to-br', FRIEND_COLORS[(idx + 2) % FRIEND_COLORS.length])}>
                        {req.requesterUsername?.[0]?.toUpperCase() || '?'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm">@{req.requesterUsername}</p>
                      <p className="text-xs text-muted-foreground">Arkadaşlık isteği gönderdi</p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        className="gap-1 h-8"
                        onClick={() => handleAccept(req.id)}
                        disabled={respondMutation.isPending}
                      >
                        <Check className="w-3 h-3" />
                        {t('accept')}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1 h-8 text-destructive"
                        onClick={() => handleReject(req.id)}
                        disabled={respondMutation.isPending}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </motion.div>
          )}
        </TabsContent>

        {/* Activity Feed */}
        <TabsContent value="activity" className="mt-4">
          <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-3">
            {MOCK_ACTIVITY.map((activity) => (
              <motion.div key={activity.id} variants={itemVariants}>
                <Card className="flex items-center gap-3 p-4 border-border/50">
                  <div className={cn(
                    'w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0',
                    activity.action === 'finished' ? 'bg-nexus-emerald/10' :
                    activity.action === 'started' ? 'bg-nexus-amber/10' :
                    activity.action === 'reviewed' ? 'bg-yellow-500/10' :
                    'bg-primary/10'
                  )}>
                    {activity.action === 'finished' ? <BookOpen className="w-4 h-4 text-nexus-emerald" /> :
                     activity.action === 'started' ? <Clock className="w-4 h-4 text-nexus-amber" /> :
                     activity.action === 'reviewed' ? <Star className="w-4 h-4 text-yellow-500 fill-current" /> :
                     <Gift className="w-4 h-4 text-primary" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm">
                      <span className="font-semibold">{activity.username}</span>{' '}
                      {activity.action === 'finished' ? 'kitabını bitirdi:' :
                       activity.action === 'started' ? 'okumaya başladı:' :
                       activity.action === 'reviewed' ? 'değerlendirdi:' :
                       `${activity.to} kitap önerdi:`}{' '}
                      <span className="font-medium text-primary">{activity.book}</span>
                      {activity.rating && (
                        <span className="text-yellow-500 ml-1">{'★'.repeat(activity.rating)}</span>
                      )}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">{activity.time}</p>
                  </div>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
