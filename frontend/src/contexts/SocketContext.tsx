import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from './AuthContext';

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
  subscribeToActions: () => void;
  unsubscribeFromActions: () => void;
  subscribeToLeaderboard: () => void;
  unsubscribeFromLeaderboard: () => void;
  subscribeToMarketplace: () => void;
  unsubscribeFromMarketplace: () => void;
  subscribeToChallenge: (challengeId: string) => void;
  unsubscribeFromChallenge: (challengeId: string) => void;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within SocketProvider');
  }
  return context;
};

interface SocketProviderProps {
  children: ReactNode;
}

export const SocketProvider: React.FC<SocketProviderProps> = ({ children }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const { token, isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isAuthenticated || !token) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
        setIsConnected(false);
      }
      return;
    }

    const newSocket = io(import.meta.env.VITE_API_URL || 'http://localhost:3000', {
      auth: {
        token
      }
    });

    newSocket.on('connect', () => {
      console.log('Socket connected');
      setIsConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('Socket disconnected');
      setIsConnected(false);
    });

    newSocket.on('error', (error) => {
      console.error('Socket error:', error);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [isAuthenticated, token]);

  const subscribeToActions = () => {
    socket?.emit('subscribe:actions');
  };

  const unsubscribeFromActions = () => {
    socket?.emit('unsubscribe:actions');
  };

  const subscribeToLeaderboard = () => {
    socket?.emit('subscribe:leaderboard');
  };

  const unsubscribeFromLeaderboard = () => {
    socket?.emit('unsubscribe:leaderboard');
  };

  const subscribeToMarketplace = () => {
    socket?.emit('subscribe:marketplace');
  };

  const unsubscribeFromMarketplace = () => {
    socket?.emit('unsubscribe:marketplace');
  };

  const subscribeToChallenge = (challengeId: string) => {
    socket?.emit('subscribe:challenge', challengeId);
  };

  const unsubscribeFromChallenge = (challengeId: string) => {
    socket?.emit('unsubscribe:challenge', challengeId);
  };

  return (
    <SocketContext.Provider
      value={{
        socket,
        isConnected,
        subscribeToActions,
        unsubscribeFromActions,
        subscribeToLeaderboard,
        unsubscribeFromLeaderboard,
        subscribeToMarketplace,
        unsubscribeFromMarketplace,
        subscribeToChallenge,
        unsubscribeFromChallenge
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};
