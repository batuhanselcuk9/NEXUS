// =====================================
// ChatRoom Entity Types
// =====================================

export interface ChatRoom {
  id: string;
  name: string;
  type: RoomType;
  bookId?: string;
  bookTitle?: string;
  bookCoverUrl?: string;
  description?: string;
  memberCount: number;
  onlineCount: number;
  lastMessage?: {
    content: string;
    username: string;
    createdAt: string;
  };
  createdAt: string;
}

export type RoomType = 'book_club' | 'direct' | 'genre';

export interface RoomMember {
  userId: string;
  username: string;
  avatarUrl: string;
  isOnline: boolean;
  joinedAt: string;
}

export interface CreateRoomPayload {
  name: string;
  type: RoomType;
  bookId?: string;
  description?: string;
}
