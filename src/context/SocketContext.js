import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';
import { SOCKET_URL } from '../utils/config';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { token, isAuthenticated, loading } = useAuth();
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef(null);

  useEffect(() => {
    // Don't connect while auth is loading or if not authenticated
    if (loading || !isAuthenticated || !token) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setSocket(null);
        setIsConnected(false);
      }
      return;
    }

    // Create socket connection
    const socketInstance = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    socketInstance.on('connect', () => {
      console.log('🔌 Socket connected');
      setIsConnected(true);
    });

    socketInstance.on('disconnect', () => {
      console.log('❌ Socket disconnected');
      setIsConnected(false);
    });

    socketInstance.on('connect_error', (error) => {
      console.log('Socket connection error:', error.message);
      console.log('Full error:', JSON.stringify(error));
    });

    socketRef.current = socketInstance;
    setSocket(socketInstance);

    // Cleanup on unmount or auth change
    return () => {
      if (socketInstance) {
        socketInstance.disconnect();
      }
    };
  }, [loading, isAuthenticated, token]);

  // Reconnect function
  const reconnect = () => {
    if (socketRef.current && token) {
      socketRef.current.auth = { token };
      socketRef.current.connect();
    }
  };

  const value = {
    socket,
    isConnected: Boolean(isConnected),
    reconnect,
  };

  return (
    <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
  );
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (!context) {
    return { socket: null, isConnected: false, reconnect: () => {} };
  }
  return context;
}
