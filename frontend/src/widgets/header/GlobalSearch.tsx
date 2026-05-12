'use client';

import { useState, useRef, useEffect } from 'react';
import { Search, Loader2, BookOpen, User as UserIcon } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useTranslations } from 'next-intl';
import { useExternalSearch } from '@/entities/book/api/useBooks';
import { useUserSearch } from '@/entities/user/api/useUsers';
import { useDebounce } from '@/shared/lib/hooks/useDebounce';
import { useRouter } from 'next/navigation';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';

export function GlobalSearch() {
  const t = useTranslations('nav');
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const debouncedQuery = useDebounce(query, 500);
  
  const { data: books, isLoading: isLoadingBooks } = useExternalSearch(debouncedQuery);
  const { data: users, isLoading: isLoadingUsers } = useUserSearch(debouncedQuery);
  
  const isLoading = isLoadingBooks || isLoadingUsers;
  const hasResults = (books && books.length > 0) || (users && users.length > 0);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative w-full" ref={containerRef}>
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
      <Input
        placeholder="Kitap veya kullanıcı ara..."
        className="pl-9 bg-muted/50 border-transparent focus:border-primary/30 focus:bg-background transition-all duration-200"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setIsOpen(true);
        }}
        onFocus={() => setIsOpen(true)}
      />

      {isOpen && query.length >= 2 && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-popover text-popover-foreground rounded-md border shadow-lg z-50 overflow-hidden">
          <ScrollArea className="max-h-[70vh]">
            {isLoading ? (
              <div className="flex items-center justify-center p-4">
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
              </div>
            ) : !hasResults ? (
              <div className="p-4 text-center text-sm text-muted-foreground">
                Sonuç bulunamadı
              </div>
            ) : (
              <div className="flex flex-col">
                {/* Users Section */}
                {users && users.length > 0 && (
                  <div className="p-2">
                    <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Kullanıcılar
                    </div>
                    {users.slice(0, 3).map(user => (
                      <button
                        key={user.id}
                        onClick={() => {
                          setIsOpen(false);
                          router.push('/friends'); // Usually goes to a user profile, but routing to friends page for now where they can be added
                        }}
                        className="w-full flex items-center gap-3 px-2 py-2 hover:bg-accent hover:text-accent-foreground rounded-sm text-left transition-colors"
                      >
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="text-xs bg-primary/10 text-primary">
                            {user.username?.[0]?.toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col overflow-hidden">
                          <span className="text-sm font-medium truncate">@{user.username}</span>
                          <span className="text-xs text-muted-foreground truncate">{user.firstName} {user.lastName}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
                
                {/* Books Section */}
                {books && books.length > 0 && (
                  <div className="p-2 border-t border-border">
                    <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Kitaplar
                    </div>
                    {books.slice(0, 5).map(book => (
                      <button
                        key={book.id}
                        onClick={() => {
                          setIsOpen(false);
                          router.push(`/library/${book.id}`);
                        }}
                        className="w-full flex items-center gap-3 px-2 py-2 hover:bg-accent hover:text-accent-foreground rounded-sm text-left transition-colors"
                      >
                        <div className="h-10 w-8 bg-muted rounded-sm flex items-center justify-center shrink-0 overflow-hidden relative">
                          {book.coverUrl ? (
                            <img 
                              src={book.coverUrl.includes('covers.openlibrary.org') && !book.coverUrl.includes('default=false') ? `${book.coverUrl}?default=false` : book.coverUrl} 
                              alt={book.title} 
                              className="object-cover w-full h-full" 
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                                e.currentTarget.parentElement?.classList.add('fallback-icon');
                              }}
                            />
                          ) : (
                            <BookOpen className="h-4 w-4 text-muted-foreground/50 fallback-icon-svg" />
                          )}
                        </div>
                        <div className="flex flex-col overflow-hidden">
                          <span className="text-sm font-medium truncate">{book.title}</span>
                          <span className="text-xs text-muted-foreground truncate">{book.author}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </ScrollArea>
        </div>
      )}
    </div>
  );
}
