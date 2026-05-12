import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import redisClient from './redisClient';

interface JwtPayload {
    sub: string; // user ID
}

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:8000/api/v1';

/**
 * Persist a message to the FastAPI backend (PostgreSQL).
 * Fire-and-forget: we don't block the real-time flow on DB writes.
 */
async function persistMessage(roomId: string, userId: string, content: string, token: string) {
    try {
        const res = await fetch(`${BACKEND_URL}/chat/rooms/${roomId}/messages`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify({ content }),
        });
        if (!res.ok) {
            console.warn(`Failed to persist message: ${res.status}`);
        }
    } catch (err) {
        console.warn('Message persistence failed (non-critical):', err);
    }
}

/**
 * Look up the ChatRoom ID for a given bookId.
 * Uses Redis as a cache to avoid repeated API calls.
 */
async function getRoomIdForBook(bookId: string): Promise<string | null> {
    const cacheKey = `chatroom_for_book_${bookId}`;
    const cached = await redisClient.get(cacheKey);
    if (cached) return cached;

    try {
        const res = await fetch(`${BACKEND_URL}/chat/rooms`);
        if (!res.ok) return null;
        const rooms: { id: string; bookId: string }[] = await res.json();
        // Cache all mappings
        for (const room of rooms) {
            await redisClient.set(`chatroom_for_book_${room.bookId}`, room.id, { EX: 3600 });
        }
        const match = rooms.find(r => r.bookId === bookId);
        return match?.id || null;
    } catch {
        return null;
    }
}

export const setupSockets = (io: Server) => {
    // Middleware for Auth
    io.use((socket, next) => {
        const token = socket.handshake.auth.token;
        if (!token) {
            return next(new Error('Authentication error'));
        }
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret') as JwtPayload & { username?: string, first_name?: string };
            socket.data.userId = decoded.sub;
            socket.data.username = decoded.username || decoded.first_name || 'User';
            socket.data.token = token; // keep token for backend API calls
            next();
        } catch (error) {
            console.error('Socket authentication failed:', error);
            next(new Error('Authentication error'));
        }
    });

    io.on('connection', (socket: Socket) => {
        console.log(`User connected: ${socket.data.userId} (socket_id: ${socket.id})`);

        // Join room specific to a book
        socket.on('join_book_room', async (bookId: string) => {
            const roomName = `book_room_${bookId}`;
            socket.join(roomName);
            
            // Increment active user count for UX
            await redisClient.sAdd(`active_users_${roomName}`, socket.data.userId);
            const activeUsers = await redisClient.sCard(`active_users_${roomName}`);
            
            io.to(roomName).emit('room_info', { activeUsers, bookId });
            console.log(`User ${socket.data.userId} joined room ${roomName}`);
        });

        // Handle sending a message
        socket.on('send_message', async (data: { bookId: string, text: string }) => {
            const roomName = `book_room_${data.bookId}`;
            
            const messageObj = {
                userId: socket.data.userId,
                username: socket.data.username,
                text: data.text,
                timestamp: new Date().toISOString()
            };
            
            // Save to Redis queue (recent 50 messages for quick retrieval)
            await redisClient.lPush(`messages_${roomName}`, JSON.stringify(messageObj));
            await redisClient.lTrim(`messages_${roomName}`, 0, 49);
            
            // Broadcast to all clients in the room
            io.to(roomName).emit('new_message', messageObj);

            // Persist to PostgreSQL via FastAPI (fire-and-forget)
            const chatRoomId = await getRoomIdForBook(data.bookId);
            if (chatRoomId) {
                persistMessage(chatRoomId, socket.data.userId, data.text, socket.data.token);
            }
        });

        // Typing indicator
        socket.on('typing', (data: { bookId: string, isTyping: boolean }) => {
            const roomName = `book_room_${data.bookId}`;
            socket.to(roomName).emit('user_typing', { userId: socket.data.userId, isTyping: data.isTyping });
        });

        // Disconnect
        socket.on('disconnecting', async () => {
            for (const room of socket.rooms) {
                if (room.startsWith('book_room_')) {
                    await redisClient.sRem(`active_users_${room}`, socket.data.userId);
                    const activeUsers = await redisClient.sCard(`active_users_${room}`);
                    io.to(room).emit('room_info', { activeUsers });
                }
            }
        });

        socket.on('disconnect', () => {
             console.log(`User disconnected: ${socket.data.userId}`);
        });
    });
};

