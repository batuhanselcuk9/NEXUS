'use client';

import { useTranslations } from 'next-intl';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageCircle,
  Send,
  Users,
  Hash,
  BookOpen,
  Smile,
  MoreHorizontal,
  ArrowLeft,
  Circle,
  Loader2
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useState, useRef, useEffect, useCallback } from 'react';
import { cn } from '@/lib/utils';
import { getSocket, disconnectSocket } from '@/shared/lib/socket';
import { useAuth } from '@/app/providers/AuthProvider';
import { useChatRooms, useRoomMessages, ChatRoomResponse } from '@/entities/chat-room/api/useChat';

interface ChatMessage {
  id: string;
  userId: string;
  username: string;
  content: string;
  timestamp: Date;
  status: 'sent' | 'delivered' | 'read';
}

interface SocketMessagePayload {
  userId: string;
  username?: string;
  text: string;
  timestamp: string;
}

const USER_COLORS = ['from-indigo-500 to-blue-500', 'from-emerald-500 to-teal-500', 'from-amber-500 to-orange-500', 'from-pink-500 to-rose-500', 'from-violet-500 to-purple-500'];

export default function ChatPage() {
  const t = useTranslations('chat');
  const { user } = useAuth();
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [activeUsersCount, setActiveUsersCount] = useState(0);
  const [isConnecting, setIsConnecting] = useState(true);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const socketRef = useRef(getSocket());

  // Fetch chat rooms from the backend API
  const { data: chatRooms = [], isLoading: isLoadingRooms } = useChatRooms();
  
  // Fetch persistent message history when a room is selected
  const { data: historyMessages } = useRoomMessages(selectedRoomId);

  // Initialize socket connection
  useEffect(() => {
    const socket = socketRef.current;
    
    const onConnect = () => setIsConnecting(false);
    const onDisconnect = () => setIsConnecting(true);
    const onConnectError = (err: any) => {
      console.error('Socket connection error:', err);
      setIsConnecting(false);
    };

    socket.connect();
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      disconnectSocket();
    };
  }, []);

  // Load persistent history when room changes
  useEffect(() => {
    if (historyMessages && historyMessages.length > 0) {
      const mapped: ChatMessage[] = historyMessages.map((m) => ({
        id: m.id,
        userId: m.userId,
        username: m.username || 'User',
        content: m.content,
        timestamp: new Date(m.createdAt),
        status: 'delivered' as const,
      }));
      setMessages(mapped);
    }
  }, [historyMessages]);

  // Room joining & event listeners
  useEffect(() => {
    if (!selectedRoomId) return;

    const socket = socketRef.current;
    
    // Join book room using the bookId from the ChatRoom record
    const activeRoomObj = chatRooms.find((r: ChatRoomResponse) => r.id === selectedRoomId);
    const bookIdForSocket = activeRoomObj?.bookId || selectedRoomId;
    socket.emit('join_book_room', bookIdForSocket);

    // Listeners
    socket.on('room_info', (data: { activeUsers: number, bookId: string }) => {
      setActiveUsersCount(data.activeUsers);
    });

    socket.on('new_message', (data: SocketMessagePayload) => {
      setMessages((prev) => [...prev, {
        id: `msg-${Date.now()}-${Math.random()}`, // Simple unique ID
        userId: data.userId,
        username: data.username || (data.userId === user?.id ? user.username : `User_${data.userId.substring(0,4)}`),
        content: data.text,
        timestamp: new Date(data.timestamp),
        status: 'delivered'
      }]);
    });

    socket.on('user_typing', (data: { userId: string, isTyping: boolean }) => {
      if (data.userId === user?.id) return;
      
      const pseudoUsername = 'User_' + data.userId.substring(0,4);
      setTypingUsers((prev) => {
        if (data.isTyping) {
          return prev.includes(pseudoUsername) ? prev : [...prev, pseudoUsername];
        } else {
          return prev.filter(u => u !== pseudoUsername);
        }
      });
    });

    return () => {
      socket.off('room_info');
      socket.off('new_message');
      socket.off('user_typing');
    };
  }, [selectedRoomId, user?.id, user?.username]);

  // Auto-scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUsers]);

  const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value);
    
    if (socketRef.current && selectedRoomId) {
      const room = chatRooms.find((r: ChatRoomResponse) => r.id === selectedRoomId);
      const bid = room?.bookId || selectedRoomId;
      socketRef.current.emit('typing', { bookId: bid, isTyping: true });
      
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      
      typingTimeoutRef.current = setTimeout(() => {
        socketRef.current.emit('typing', { bookId: bid, isTyping: false });
      }, 2000);
    }
  };

  const sendMessage = useCallback(() => {
    if (!newMessage.trim() || !selectedRoomId || !user) return;

    // Resolve bookId from the selected ChatRoom
    const room = chatRooms.find((r: ChatRoomResponse) => r.id === selectedRoomId);
    const bid = room?.bookId || selectedRoomId;

    // Send to socket.io (real-time broadcast + DB persistence via chat-service)
    socketRef.current.emit('send_message', {
      bookId: bid,
      text: newMessage.trim(),
    });

    setNewMessage('');
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    socketRef.current.emit('typing', { bookId: bid, isTyping: false });

  }, [newMessage, selectedRoomId, user, chatRooms]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    },
    [sendMessage]
  );

  const activeRoom = chatRooms.find((r: ChatRoomResponse) => r.id === selectedRoomId);

  return (
    <div className="max-w-6xl mx-auto h-[calc(100vh-10rem)] flex gap-4">
      {/* Room List Sidebar */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className={cn(
          'w-full md:w-80 flex-shrink-0 flex flex-col',
          selectedRoomId && 'hidden md:flex'
        )}
      >
        <div className="flex items-center justify-between mb-4 px-1">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-primary" />
            <h1 className="text-xl font-bold">{t('title')}</h1>
            {!isConnecting && (
               <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse ml-2" title="Connected" />
            )}
          </div>
        </div>

        <ScrollArea className="flex-1">
          <div className="space-y-2 pr-2">
            {isLoadingRooms && (
               <div className="flex justify-center p-4">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
               </div>
            )}
            {chatRooms.map((room) => {
              // Derive gradient based on UUID
              const gradients = ['from-amber-500/20 to-orange-500/20', 'from-indigo-500/20 to-blue-500/20', 'from-emerald-500/20 to-teal-500/20'];
              const grad = gradients[Math.abs(room.id.charCodeAt(0)) % gradients.length];
              
              return (
                 <motion.div key={room.id} whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}>
                  <Card
                    className={cn(
                      'p-3 cursor-pointer transition-all duration-200 border-border/50',
                      selectedRoomId === room.id
                        ? 'bg-primary/5 border-primary/30 shadow-sm'
                        : 'hover:bg-muted/50'
                    )}
                    onClick={() => setSelectedRoomId(room.id)}
                  >
                    <div className="flex items-start gap-3">
                      <div className={cn(
                        'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 bg-gradient-to-br', grad
                      )}>
                         <BookOpen className="w-4 h-4 text-foreground/70" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-semibold truncate">{room.name}</p>
                          {selectedRoomId === room.id && (
                             <div className="flex items-center gap-1 text-[10px] text-nexus-emerald">
                              <Circle className="w-2 h-2 fill-current" />
                              {activeUsersCount}
                            </div>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground truncate mt-0.5">
                           {room.description || 'Kitap kulübü sohbeti'}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline" className="text-[9px] h-4 px-1.5 border-primary/20 bg-primary/5">
                            #KitapKulübü
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </ScrollArea>
      </motion.div>

      {/* Chat Window Container */}
      {selectedRoomId && activeRoom ? (
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex-1 flex flex-col border border-border/50 rounded-xl overflow-hidden bg-card"
        >
          {/* Chat Header */}
          <div className="flex items-center gap-3 px-4 h-14 border-b border-border/50 bg-muted/20">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden h-8 w-8"
              onClick={() => setSelectedRoomId(null)}
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm truncate">{activeRoom.name}</p>
              <p className="text-[10px] text-muted-foreground">
                {activeUsersCount} {t('online')}
              </p>
            </div>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <MoreHorizontal className="w-4 h-4" />
            </Button>
          </div>

          {/* Messages Area */}
          <ScrollArea className="flex-1 px-4">
            <div className="space-y-3 py-4">
              {messages.length === 0 && (
                <div className="flex flex-col items-center justify-center p-8 text-center text-muted-foreground">
                   <div className="w-12 h-12 rounded-full bg-muted/50 flex items-center justify-center mb-4">
                      <MessageCircle className="w-6 h-6" />
                   </div>
                   <p className="text-sm font-medium">Bu odada henüz mesaj yok</p>
                   <p className="text-xs mt-1">İlk mesajı sen gönder!</p>
                </div>
              )}
              {messages.map((msg) => {
                const isOwn = msg.userId === user?.id;
                const colorIdx = msg.userId.charCodeAt(0) % USER_COLORS.length;
                
                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn('flex gap-2', isOwn && 'flex-row-reverse')}
                  >
                    {!isOwn && (
                      <Avatar className="w-7 h-7 flex-shrink-0 mt-1">
                        <AvatarFallback className={cn('text-[10px] text-white bg-gradient-to-br', USER_COLORS[colorIdx])}>
                          {msg.username.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    )}
                    <div className={cn('max-w-[70%]', isOwn && 'text-right')}>
                      {!isOwn && (
                        <p className="text-[10px] font-medium text-muted-foreground mb-0.5 ml-1">
                          {msg.username}
                        </p>
                      )}
                      <div
                        className={cn(
                          'rounded-2xl px-3 py-2 text-sm inline-block text-left relative group',
                          isOwn
                            ? 'bg-primary text-primary-foreground rounded-tr-md'
                            : 'bg-muted/60 rounded-tl-md'
                        )}
                      >
                        {msg.content}
                      </div>
                      <div className={cn('flex items-center gap-1 mt-0.5 text-[9px] text-muted-foreground', isOwn && 'justify-end')}>
                        <span>
                          {msg.timestamp.toLocaleTimeString('tr-TR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        {isOwn && (
                          <span>
                            {msg.status === 'read' ? '✓✓' : msg.status === 'delivered' ? '✓' : '•'}
                          </span>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}

              {/* Typing indicator */}
              <AnimatePresence>
                {typingUsers.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 5 }}
                    className="flex items-center gap-2 text-xs text-muted-foreground"
                  >
                    <div className="flex gap-0.5 px-3 py-2 bg-muted/40 rounded-full">
                      <motion.span animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1, delay: 0 }} className="w-1.5 h-1.5 rounded-full bg-foreground/30" />
                      <motion.span animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-1.5 h-1.5 rounded-full bg-foreground/30" />
                      <motion.span animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-1.5 h-1.5 rounded-full bg-foreground/30" />
                    </div>
                    <span>{typingUsers.join(', ')} {t('typing')}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          {/* Input Area */}
          <div className="flex gap-2 items-center px-4 py-3 border-t border-border/50 bg-muted/10">
            <Button variant="ghost" size="icon" className="h-9 w-9 flex-shrink-0">
              <Smile className="w-4 h-4" />
            </Button>
            <Input
              value={newMessage}
              onChange={handleTyping}
              onKeyDown={handleKeyDown}
              placeholder={t('messagePlaceholder')}
              className="bg-muted/50 border-transparent focus:border-primary/30 rounded-xl"
              id="chat-input"
              disabled={isConnecting}
            />
            <Button
              onClick={sendMessage}
              disabled={!newMessage.trim() || isConnecting}
              size="icon"
              className="h-9 w-9 rounded-xl flex-shrink-0"
              id="chat-send"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </motion.div>
      ) : (
        <div className="hidden md:flex flex-1 items-center justify-center text-center bg-card rounded-xl border border-border/50">
          <div>
            <div className="p-4 rounded-full bg-primary/5 mx-auto w-fit mb-4">
              <MessageCircle className="w-10 h-10 text-primary/40" />
            </div>
            <p className="text-muted-foreground">Sohbet başlatmak için bir oda seçin</p>
          </div>
        </div>
      )}
    </div>
  );
}
