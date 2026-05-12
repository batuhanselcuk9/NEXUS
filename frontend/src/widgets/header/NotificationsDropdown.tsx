'use client';

import { useState } from 'react';
import { Bell, UserPlus, BookOpen, MessageCircle } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { useFriendRequests } from '@/features/friends/api/useFriends';
import { useRouter } from 'next/navigation';
import { formatDistanceToNow } from 'date-fns';
import { tr } from 'date-fns/locale';

export function NotificationsDropdown() {
  const router = useRouter();
  const { data: requests = [] } = useFriendRequests('received');
  
  // Combine real requests with some mock notifications for demo
  const notifications = [
    ...requests.map(req => ({
      id: req.id,
      type: 'friend_request',
      title: 'Yeni Arkadaşlık İsteği',
      description: `@${req.requesterUsername} sana arkadaşlık isteği gönderdi.`,
      icon: UserPlus,
      color: 'text-nexus-indigo',
      link: '/friends',
      time: new Date(req.createdAt)
    })),
    {
      id: 'mock-1',
      type: 'system',
      title: 'Hoş Geldin!',
      description: 'NexusReads hesabın başarıyla oluşturuldu. İlk kitabını aramaya başla.',
      icon: BookOpen,
      color: 'text-primary',
      link: '/',
      time: new Date(Date.now() - 1000 * 60 * 60 * 24) // 1 day ago
    }
  ];
  
  const unreadCount = notifications.length;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground hover:text-foreground relative"
          id="notifications-btn"
        >
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-nexus-amber rounded-full animate-pulse" />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <div className="flex items-center justify-between px-4 py-2">
          <h3 className="font-semibold text-sm">Bildirimler</h3>
          {unreadCount > 0 && (
            <span className="text-xs bg-muted px-2 py-0.5 rounded-full text-muted-foreground">
              {unreadCount} Yeni
            </span>
          )}
        </div>
        <DropdownMenuSeparator />
        <div className="max-h-[300px] overflow-y-auto">
          {notifications.length > 0 ? (
            notifications.map((notif) => (
              <DropdownMenuItem
                key={notif.id}
                className="flex items-start gap-3 p-3 cursor-pointer"
                onClick={() => router.push(notif.link)}
              >
                <div className={`mt-0.5 p-1.5 bg-muted rounded-full ${notif.color}`}>
                  <notif.icon className="w-4 h-4" />
                </div>
                <div className="flex-1 space-y-1">
                  <p className="text-sm font-medium leading-none">{notif.title}</p>
                  <p className="text-xs text-muted-foreground line-clamp-2">{notif.description}</p>
                  <p className="text-[10px] text-muted-foreground/70">
                    {formatDistanceToNow(notif.time, { addSuffix: true, locale: tr })}
                  </p>
                </div>
              </DropdownMenuItem>
            ))
          ) : (
            <div className="p-6 text-center text-sm text-muted-foreground">
              <Bell className="w-8 h-8 mx-auto mb-2 opacity-20" />
              Yeni bildiriminiz yok.
            </div>
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
