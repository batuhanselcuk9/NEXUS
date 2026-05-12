'use client';

import { useTranslations } from 'next-intl';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bot,
  Send,
  Sparkles,
  GraduationCap,
  BookHeart,
  Moon,
  Zap,
  User,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { useState, useRef, useEffect, useCallback, Component, ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { LibrarianPersona } from '@/entities/user/model/types';
import apiClient from '@/shared/lib/api-client';

// ============================================
// Error Boundary for AI Service failures
// ============================================
interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

class AIErrorBoundary extends Component<
  { children: ReactNode; fallback?: ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: ReactNode; fallback?: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <Card className="p-6 border-destructive/30 bg-destructive/5">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-destructive" />
              <div>
                <p className="font-medium text-destructive">AI Kütüphaneci şu an meşgul</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Lütfen birkaç saniye sonra tekrar deneyin.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => this.setState({ hasError: false })}
                className="ml-auto"
              >
                <RefreshCw className="w-3 h-3 mr-1" />
                Tekrar Dene
              </Button>
            </div>
          </Card>
        )
      );
    }
    return this.props.children;
  }
}

// ============================================
// Types
// ============================================
interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

const PERSONA_CONFIG = {
  academic: {
    icon: GraduationCap,
    emoji: '🎓',
    gradient: 'from-blue-500 to-indigo-600',
    bg: 'bg-blue-500/10',
    border: 'border-blue-500/20',
  },
  bookworm: {
    icon: BookHeart,
    emoji: '📚',
    gradient: 'from-amber-500 to-orange-600',
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/20',
  },
  storyteller: {
    icon: Moon,
    emoji: '🌙',
    gradient: 'from-purple-500 to-violet-600',
    bg: 'bg-purple-500/10',
    border: 'border-purple-500/20',
  },
};

// Persona context prefixes sent to the backend AI
const PERSONA_PROMPTS: Record<LibrarianPersona, string> = {
  academic: '[Persona: Akademisyen — Resmi, analitik bir dil kullan. Akademik referanslar ve eleştirel bakış açısıyla yanıt ver.]',
  bookworm: '[Persona: Kitap Kurdu — Heyecanlı, samimi ve emoji dolu bir dil kullan. Kitaplara olan tutkunu göster!]',
  storyteller: '[Persona: Hikaye Anlatıcısı — Gizemli, atmosferik bir dil kullan. Cevaplarını bir hikaye gibi anlat, italik betimlemeler ekle.]',
};

// ============================================
// Main Librarian Page
// ============================================
export default function LibrarianPage() {
  const t = useTranslations('librarian');
  const [persona, setPersona] = useState<LibrarianPersona>('bookworm');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom using useRef
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: content.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      // Build message with persona context for the AI
      const personaPrefix = PERSONA_PROMPTS[persona];
      const fullMessage = `${personaPrefix}\n\nKullanıcı sorusu: ${content.trim()}`;

      const { data } = await apiClient.post<{ response: string }>('/ai/chat', {
        message: fullMessage,
      });

      const aiMsg: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        role: 'assistant',
        content: data.response,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (error) {
      // Graceful fallback if AI service is unavailable
      const errorMsg: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        role: 'assistant',
        content: '⚠️ AI Kütüphaneci şu anda yanıt veremiyor. Lütfen birkaç saniye sonra tekrar deneyin. Backend servisi çalıştığından emin olun.',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, persona]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  }, [input, sendMessage]);

  const quickActions = [
    { key: 'mood', icon: '🎭' },
    { key: 'similar', icon: '💎' },
    { key: 'analyze', icon: '📊' },
    { key: 'surprise', icon: '🎲' },
  ];

  const config = PERSONA_CONFIG[persona];

  return (
    <AIErrorBoundary>
      <div className="max-w-4xl mx-auto h-[calc(100vh-10rem)] flex flex-col space-y-4">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <Bot className="w-6 h-6 text-primary" />
                {t('title')}
              </h1>
              <p className="text-sm text-muted-foreground">{t('subtitle')}</p>
            </div>
          </div>
        </motion.div>

        {/* Persona Selector */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-3 gap-3"
        >
          {(Object.keys(PERSONA_CONFIG) as LibrarianPersona[]).map((p) => {
            const pc = PERSONA_CONFIG[p];
            const isActive = persona === p;
            return (
              <motion.div key={p} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Card
                  className={cn(
                    'p-3 cursor-pointer transition-all duration-200 border-2',
                    isActive
                      ? `${pc.border} ${pc.bg} shadow-md`
                      : 'border-transparent hover:border-border hover:bg-muted/30'
                  )}
                  onClick={() => setPersona(p)}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{pc.emoji}</span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">
                        {t(`personas.${p}` as any)}
                      </p>
                      <p className="text-[10px] text-muted-foreground truncate hidden sm:block">
                        {t(`personas.${p}Desc` as any)}
                      </p>
                    </div>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>

        <Separator />

        {/* Chat Messages */}
        <ScrollArea className="flex-1 pr-4">
          <div className="space-y-4 pb-4">
            {messages.length === 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center justify-center py-16 text-center"
              >
                <div className={`p-4 rounded-full ${config.bg} mb-4`}>
                  <Bot className={`w-10 h-10 ${config.gradient === 'from-blue-500 to-indigo-600' ? 'text-blue-500' : config.gradient === 'from-amber-500 to-orange-600' ? 'text-amber-500' : 'text-purple-500'}`} />
                </div>
                <p className="text-lg font-semibold">
                  {config.emoji} {t(`personas.${persona}` as any)}
                </p>
                <p className="text-sm text-muted-foreground mt-1 max-w-md">
                  {t(`personas.${persona}Desc` as any)}
                </p>
              </motion.div>
            )}

            <AnimatePresence>
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    'flex gap-3',
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  )}
                >
                  {msg.role === 'assistant' && (
                    <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${config.gradient} flex items-center justify-center flex-shrink-0 mt-1`}>
                      <span className="text-sm">{config.emoji}</span>
                    </div>
                  )}
                  <div
                    className={cn(
                      'max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed',
                      msg.role === 'user'
                        ? 'bg-primary text-primary-foreground rounded-tr-md'
                        : `bg-muted/60 ${config.border} border rounded-tl-md`
                    )}
                  >
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                    <p className={cn(
                      'text-[10px] mt-1',
                      msg.role === 'user' ? 'text-primary-foreground/60' : 'text-muted-foreground'
                    )}>
                      {msg.timestamp.toLocaleTimeString('tr-TR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  {msg.role === 'user' && (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary/80 to-accent/80 flex items-center justify-center flex-shrink-0 mt-1">
                      <User className="w-4 h-4 text-primary-foreground" />
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>

            {/* Typing indicator */}
            {isLoading && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex gap-3"
              >
                <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${config.gradient} flex items-center justify-center flex-shrink-0`}>
                  <span className="text-sm">{config.emoji}</span>
                </div>
                <div className={`rounded-2xl rounded-tl-md px-4 py-3 ${config.bg} ${config.border} border`}>
                  <div className="flex gap-1">
                    <motion.span
                      animate={{ opacity: [0.3, 1, 0.3] }}
                      transition={{ repeat: Infinity, duration: 1.2, delay: 0 }}
                      className="w-2 h-2 rounded-full bg-foreground/30"
                    />
                    <motion.span
                      animate={{ opacity: [0.3, 1, 0.3] }}
                      transition={{ repeat: Infinity, duration: 1.2, delay: 0.2 }}
                      className="w-2 h-2 rounded-full bg-foreground/30"
                    />
                    <motion.span
                      animate={{ opacity: [0.3, 1, 0.3] }}
                      transition={{ repeat: Infinity, duration: 1.2, delay: 0.4 }}
                      className="w-2 h-2 rounded-full bg-foreground/30"
                    />
                  </div>
                </div>
              </motion.div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* Quick Actions */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {quickActions.map((action) => (
            <Button
              key={action.key}
              variant="outline"
              size="sm"
              className="flex-shrink-0 gap-1.5 text-xs rounded-full hover:bg-primary/5 hover:border-primary/30"
              onClick={() => sendMessage(t(`quickActions.${action.key}` as any))}
              disabled={isLoading}
            >
              <span>{action.icon}</span>
              {t(`quickActions.${action.key}` as any)}
            </Button>
          ))}
        </div>

        {/* Input */}
        <div className="flex gap-2 items-end">
          <Textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('placeholder')}
            className="min-h-[44px] max-h-32 resize-none bg-muted/50 border-transparent focus:border-primary/30 focus:bg-background rounded-xl"
            rows={1}
            id="librarian-input"
          />
          <Button
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || isLoading}
            size="icon"
            className="h-11 w-11 rounded-xl shadow-lg shadow-primary/20 flex-shrink-0"
            id="librarian-send"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </AIErrorBoundary>
  );
}
