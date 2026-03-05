import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { Alert, Vibration, Platform } from 'react-native';
import { io } from 'socket.io-client';
import { SOCKET_URL } from '../utils/config';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

// Navigation ref to allow navigation from outside components
let _navigationRef = null;
export const setNavigationRef = (ref) => {
  _navigationRef = ref;
};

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

    // 🔔 Listen for order ready notifications (for waiters)
    socketInstance.on('order_ready', (data) => {
      console.log('🔔 Order ready notification:', data);

      // Vibrate the phone to alert the waiter
      Vibration.vibrate(Platform.OS === 'ios' ? 1000 : [0, 500, 200, 500]);

      // Show alert popup
      Alert.alert(
        '🍽️ Order Ready!',
        `Order #${data.orderNumber} is ready for pickup!\n\nCustomer: ${data.customerName}\nItems: ${data.itemCount} item(s)`,
        [
          { text: 'Dismiss', style: 'cancel' },
          {
            text: 'View Orders',
            onPress: () => {
              // Navigate to the Orders tab
              if (_navigationRef && _navigationRef.current) {
                _navigationRef.current.navigate('Main', { screen: 'Orders' });
              }
            },
          },
        ],
        { cancelable: false }
      );
    });

    socketRef.current = socketInstance;
    setSocket(socketInstance);

    // Cleanup on unmount or auth change
    return () => {
      if (socketInstance) {
        socketInstance.off('order_ready');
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

