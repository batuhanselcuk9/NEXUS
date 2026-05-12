import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import { setupSockets } from './socket';
import { connectRedis } from './redisClient';

dotenv.config();

const app = express();
const server = http.createServer(app);

app.use(cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
}));

// Setup Socket.IO Server
const io = new Server(server, {
    cors: {
        origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
        methods: ["GET", "POST"],
        credentials: true
    }
});

// Setup socket events & logic
setupSockets(io);

const PORT = process.env.PORT || 3001;

const startServer = async () => {
    try {
        await connectRedis();
        server.listen(PORT, () => {
             console.log(`Chat Service running on port ${PORT}`);
        });
    } catch (err) {
        console.error("Failed to start server", err);
        process.exit(1);
    }
};

startServer();
