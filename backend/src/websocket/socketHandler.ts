import { Server as SocketIOServer, Socket } from 'socket.io';
import { logger } from '../utils/logger';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  walletAddress?: string;
}

export const setupWebSocket = (io: SocketIOServer) => {
  // Authentication middleware
  io.use((socket: AuthenticatedSocket, next) => {
    const token = socket.handshake.auth.token;

    if (!token) {
      return next(new Error('Authentication error'));
    }

    try {
      const decoded = jwt.verify(token, JWT_SECRET) as {
        userId: string;
        walletAddress: string;
      };

      socket.userId = decoded.userId;
      socket.walletAddress = decoded.walletAddress;
      next();
    } catch (error) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    logger.info('Client connected', {
      socketId: socket.id,
      userId: socket.userId
    });

    // Join user-specific room
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
    }

    // Handle action verification updates
    socket.on('subscribe:actions', () => {
      socket.join('actions');
      logger.debug('Client subscribed to actions', { socketId: socket.id });
    });

    socket.on('unsubscribe:actions', () => {
      socket.leave('actions');
      logger.debug('Client unsubscribed from actions', { socketId: socket.id });
    });

    // Handle leaderboard updates
    socket.on('subscribe:leaderboard', () => {
      socket.join('leaderboard');
      logger.debug('Client subscribed to leaderboard', { socketId: socket.id });
    });

    socket.on('unsubscribe:leaderboard', () => {
      socket.leave('leaderboard');
      logger.debug('Client unsubscribed from leaderboard', { socketId: socket.id });
    });

    // Handle marketplace updates
    socket.on('subscribe:marketplace', () => {
      socket.join('marketplace');
      logger.debug('Client subscribed to marketplace', { socketId: socket.id });
    });

    socket.on('unsubscribe:marketplace', () => {
      socket.leave('marketplace');
      logger.debug('Client unsubscribed from marketplace', { socketId: socket.id });
    });

    // Handle challenge updates
    socket.on('subscribe:challenge', (challengeId: string) => {
      socket.join(`challenge:${challengeId}`);
      logger.debug('Client subscribed to challenge', {
        socketId: socket.id,
        challengeId
      });
    });

    socket.on('unsubscribe:challenge', (challengeId: string) => {
      socket.leave(`challenge:${challengeId}`);
      logger.debug('Client unsubscribed from challenge', {
        socketId: socket.id,
        challengeId
      });
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      logger.info('Client disconnected', {
        socketId: socket.id,
        userId: socket.userId
      });
    });

    // Handle errors
    socket.on('error', (error) => {
      logger.error('Socket error', {
        socketId: socket.id,
        error
      });
    });
  });

  return io;
};

// Helper functions to emit events
export const emitActionVerified = (io: SocketIOServer, actionData: any) => {
  io.to('actions').emit('action:verified', actionData);
  io.to(`user:${actionData.userId}`).emit('action:verified', actionData);
};

export const emitLeaderboardUpdate = (io: SocketIOServer, leaderboardData: any) => {
  io.to('leaderboard').emit('leaderboard:update', leaderboardData);
};

export const emitMarketplaceUpdate = (io: SocketIOServer, orderData: any) => {
  io.to('marketplace').emit('marketplace:update', orderData);
};

export const emitChallengeUpdate = (io: SocketIOServer, challengeId: string, data: any) => {
  io.to(`challenge:${challengeId}`).emit('challenge:update', data);
};

export const emitUserNotification = (io: SocketIOServer, userId: string, notification: any) => {
  io.to(`user:${userId}`).emit('notification', notification);
};
