'use client';

import { useTranslations } from 'next-intl';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  Clock,
  Heart,
  ArrowRight,
  Trash2,
  MoreHorizontal,
  BookCheck,
  Star,
  Loader2,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ShelfType, ShelfItem } from '@/entities/shelf/model/types';
import { useShelves, useUpdateShelf, useRemoveFromShelf } from '@/entities/shelf/api/useShelves';
import { shelfReducer, initialShelfState } from '@/features/shelf-manager/model/shelfReducer';
import { useReducer, useEffect, useCallback } from 'react';

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
};

const itemVariants = {
  hidden: { opacity: 0, x: -20 },
  show: { opacity: 1, x: 0, transition: { duration: 0.4 } },
  exit: { opacity: 0, x: 20, transition: { duration: 0.3 } },
};

const SHELF_CONFIG = {
  read: { icon: BookCheck, color: 'text-nexus-emerald', bg: 'bg-nexus-emerald/10', gradient: 'from-emerald-500 to-teal-500' },
  reading: { icon: Clock, color: 'text-nexus-amber', bg: 'bg-nexus-amber/10', gradient: 'from-amber-500 to-orange-500' },
  wishlist: { icon: Heart, color: 'text-pink-500', bg: 'bg-pink-500/10', gradient: 'from-pink-500 to-rose-500' },
};

export default function ShelvesPage() {
  const t = useTranslations('shelves');
  const [state, dispatch] = useReducer(shelfReducer, initialShelfState);

  // Fetch shelves from the API
  const { data: shelvesData, isLoading } = useShelves();
  const updateShelfMutation = useUpdateShelf();
  const removeShelfMutation = useRemoveFromShelf();

  // Sync API data into local reducer state
  useEffect(() => {
    if (shelvesData) {
      dispatch({ type: 'SET_SHELVES', payload: shelvesData });
    }
  }, [shelvesData]);

  // Move book between shelves via API
  const handleMoveBook = useCallback(
    (itemId: string, from: ShelfType, to: ShelfType) => {
      // Optimistic local update
      dispatch({ type: 'MOVE_BOOK', payload: { itemId, from, to } });
      // Persist via API
      updateShelfMutation.mutate({ shelfId: itemId, shelfType: to });
    },
    [updateShelfMutation]
  );

  // Remove from shelf via API
  const handleRemoveBook = useCallback(
    (itemId: string, shelfType: ShelfType) => {
      // Optimistic local update
      dispatch({ type: 'REMOVE_FROM_SHELF', payload: { itemId, shelfType } });
      // Persist via API
      removeShelfMutation.mutate(itemId);
    },
    [removeShelfMutation]
  );

  const renderShelfContent = (shelfType: ShelfType) => {
    const items = state[shelfType];
    const config = SHELF_CONFIG[shelfType];

    if (isLoading) {
      return (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      );
    }

    if (items.length === 0) {
      return (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center py-16 text-center"
        >
          <div className={`p-4 rounded-full ${config.bg} mb-4`}>
            <config.icon className={`w-8 h-8 ${config.color}`} />
          </div>
          <p className="text-lg font-medium">{t('empty')}</p>
          <p className="text-sm text-muted-foreground mt-1">{t('emptyHint')}</p>
        </motion.div>
      );
    }

    return (
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="space-y-3"
      >
        <AnimatePresence mode="popLayout">
          {items.map((item) => {
            const gradients = [
              'from-indigo-600 to-purple-600',
              'from-emerald-600 to-teal-600',
              'from-amber-600 to-orange-600',
              'from-blue-600 to-violet-600',
              'from-rose-600 to-pink-600',
            ];
            const gradient = gradients[Math.abs(item.bookId.charCodeAt(0)) % gradients.length];

            return (
              <motion.div
                key={item.id}
                variants={itemVariants}
                exit="exit"
                layout
              >
                <Card className="flex items-center gap-4 p-4 border-border/50 hover:shadow-md transition-shadow group">
                  {/* Book cover */}
                  <div className={`w-14 h-[72px] rounded-lg bg-gradient-to-br ${gradient} flex-shrink-0 flex items-center justify-center shadow-md`}>
                    <BookOpen className="w-5 h-5 text-white/40" />
                  </div>

                  {/* Book info */}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate">{item.bookTitle}</p>
                    <p className="text-xs text-muted-foreground">{item.bookAuthor}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-[10px] h-5">
                        {item.bookPageCount} sayfa
                      </Badge>
                      {item.finishedAt && (
                        <span className="text-[10px] text-muted-foreground">
                          ✓ {new Date(item.finishedAt).toLocaleDateString('tr-TR')}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="opacity-0 group-hover:opacity-100 transition-opacity h-8 w-8"
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      {shelfType !== 'read' && (
                        <DropdownMenuItem onClick={() => handleMoveBook(item.id, shelfType, 'read')}>
                          <BookCheck className="w-4 h-4 mr-2 text-nexus-emerald" />
                          {t('moveToRead')}
                        </DropdownMenuItem>
                      )}
                      {shelfType !== 'reading' && (
                        <DropdownMenuItem onClick={() => handleMoveBook(item.id, shelfType, 'reading')}>
                          <Clock className="w-4 h-4 mr-2 text-nexus-amber" />
                          {t('moveToReading')}
                        </DropdownMenuItem>
                      )}
                      {shelfType !== 'wishlist' && (
                        <DropdownMenuItem onClick={() => handleMoveBook(item.id, shelfType, 'wishlist')}>
                          <Heart className="w-4 h-4 mr-2 text-pink-500" />
                          {t('moveToWishlist')}
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => handleRemoveBook(item.id, shelfType)}
                        className="text-destructive"
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        {t('removeFromShelf')}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </Card>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </motion.div>
    );
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <BookOpen className="w-6 h-6 text-primary" />
          {t('title')}
        </h1>
      </motion.div>

      <Tabs defaultValue="reading" className="w-full">
        <TabsList className="w-full grid grid-cols-3 h-12">
          {(['reading', 'read', 'wishlist'] as ShelfType[]).map((type) => {
            const config = SHELF_CONFIG[type];
            const count = state[type].length;
            return (
              <TabsTrigger
                key={type}
                value={type}
                className="gap-2 data-[state=active]:shadow-sm"
              >
                <config.icon className={`w-4 h-4 ${config.color}`} />
                <span className="hidden sm:inline">{t(type)}</span>
                <Badge variant="secondary" className="h-5 min-w-5 px-1.5 text-[10px]">
                  {count}
                </Badge>
              </TabsTrigger>
            );
          })}
        </TabsList>

        {(['reading', 'read', 'wishlist'] as ShelfType[]).map((type) => (
          <TabsContent key={type} value={type} className="mt-4">
            {renderShelfContent(type)}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
