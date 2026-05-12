// =====================================
// Application Constants
// =====================================

export const APP_NAME = 'NexusReads';

export const SUPPORTED_LOCALES = ['tr', 'en'] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'tr';

export const SHELF_TYPES = ['read', 'reading', 'wishlist'] as const;

export const PERSONA_OPTIONS = [
  {
    id: 'academic' as const,
    emoji: '🎓',
    color: 'from-blue-500 to-indigo-600',
    bgColor: 'bg-blue-500/10',
  },
  {
    id: 'bookworm' as const,
    emoji: '📚',
    color: 'from-amber-500 to-orange-600',
    bgColor: 'bg-amber-500/10',
  },
  {
    id: 'storyteller' as const,
    emoji: '🌙',
    color: 'from-purple-500 to-violet-600',
    bgColor: 'bg-purple-500/10',
  },
] as const;

export const ITEMS_PER_PAGE = 20;

export const DEBOUNCE_DELAY = 300;

export const SOCKET_EVENTS = {
  JOIN_ROOM: 'join_room',
  LEAVE_ROOM: 'leave_room',
  SEND_MESSAGE: 'send_message',
  NEW_MESSAGE: 'new_message',
  TYPING_START: 'typing_start',
  TYPING_STOP: 'typing_stop',
  USER_TYPING: 'user_typing',
  MESSAGE_DELIVERED: 'message_delivered',
  MESSAGE_READ: 'message_read',
  USER_ONLINE: 'user_online',
  USER_OFFLINE: 'user_offline',
} as const;
