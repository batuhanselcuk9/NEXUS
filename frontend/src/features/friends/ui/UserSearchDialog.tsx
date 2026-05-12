'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, UserPlus, X, Loader2, Check } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useUserSearch } from '@/entities/user/api/useUsers';
import { useSendFriendRequest } from '@/features/friends/api/useFriends';
import { useToast } from '@/components/ui/use-toast';
import { useDebounce } from '@/shared/lib/hooks/useDebounce';

export function UserSearchDialog({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 500);
  
  const { data: searchResults, isLoading } = useUserSearch(debouncedQuery);
  const { mutate: sendRequest, isPending } = useSendFriendRequest();
  const { toast } = useToast();

  const handleSendRequest = (userId: string) => {
    sendRequest(userId, {
      onSuccess: () => {
        toast({
          title: 'İstek Gönderildi',
          description: 'Arkadaşlık isteği başarıyla gönderildi.',
        });
      },
      onError: (error: any) => {
        toast({
          title: 'Hata',
          description: error?.response?.data?.detail || 'İstek gönderilirken bir hata oluştu.',
          variant: 'destructive',
        });
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Kullanıcı Ara</DialogTitle>
        </DialogHeader>
        <div className="flex items-center space-x-2 mt-2">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Kullanıcı adı veya isim ile ara..."
              className="pl-9"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>
        
        <div className="mt-4 max-h-[60vh] overflow-y-auto">
          {isLoading && debouncedQuery.length >= 2 ? (
            <div className="flex justify-center p-4">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : searchResults && searchResults.length > 0 ? (
            <div className="space-y-3">
              {searchResults.map((user) => (
                <div key={user.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-primary/10 text-primary">
                        {user.username?.[0]?.toUpperCase() || '?'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col">
                      <span className="font-medium text-sm">@{user.username}</span>
                      <span className="text-xs text-muted-foreground">{user.firstName} {user.lastName}</span>
                    </div>
                  </div>
                  <Button 
                    size="sm" 
                    variant="outline"
                    onClick={() => handleSendRequest(user.id)}
                    disabled={isPending}
                  >
                    <UserPlus className="h-4 w-4 mr-1" />
                    Ekle
                  </Button>
                </div>
              ))}
            </div>
          ) : debouncedQuery.length >= 2 ? (
            <div className="text-center p-4 text-muted-foreground text-sm">
              Kullanıcı bulunamadı.
            </div>
          ) : (
            <div className="text-center p-4 text-muted-foreground text-sm">
              Aramak için en az 2 karakter girin.
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
