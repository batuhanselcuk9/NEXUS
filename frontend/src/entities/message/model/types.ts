// =====================================
// Message Entity Types
// =====================================

export interface Message {
  id: string;
  roomId: string;
  userId: string;
  username: string;
  avatarUrl: string;
  content: string;
  status: MessageStatus;
  createdAt: string;
}

export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read';

export interface TypingIndicator {
  userId: string;
  username: string;
  roomId: string;
  isTyping: boolean;
}

export interface SendMessagePayload {
  roomId: string;
  content: string;
}
