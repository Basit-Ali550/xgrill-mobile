import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { STORAGE_KEYS, getItem, setItem, removeItem } from '../utils/storage';
import { sessionsAPI } from '../api/client';
import { useCart } from './CartContext';
import { Alert } from 'react-native';

const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const [activeSession, setActiveSession] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const { clearCart } = useCart();
  useEffect(() => {
    loadStoredSession();
  }, []);

  const loadStoredSession = async () => {
    try {
      const storedSession = await getItem(STORAGE_KEYS.SESSION);
      if (storedSession && storedSession.isActive) {
        setActiveSession(storedSession);
      }
    } catch (error) {
      console.error('Error loading session:', error);
    } finally {
      setSessionLoading(false);
    }
  };
  const startSession = useCallback(async (customerName, customerPhone) => {
    try {
      const response = await sessionsAPI.start({ customerName, customerPhone });
      const session = response.data?.data;
      
      if (session) {
        setActiveSession(session);
        await setItem(STORAGE_KEYS.SESSION, session);
      }
      
      return session;
    } catch (error) {
      console.error('Error starting session:', error);
      throw error;
    }
  }, []);
  const endSession = useCallback(async () => {
    if (!activeSession) return null;
    
    try {
      const response = await sessionsAPI.end(activeSession.id);
      const result = response.data?.data;

      setActiveSession(null);
      await removeItem(STORAGE_KEYS.SESSION);

      clearCart();
      
      return result; 
    } catch (error) {
      console.error('Error ending session:', error);
      setActiveSession(null);
      await removeItem(STORAGE_KEYS.SESSION);
      clearCart();
      throw error;
    }
  }, [activeSession, clearCart]);
  const autoEndSession = useCallback(async (data) => {
    console.log('🏁 Session auto-completed by admin:', data);
    setActiveSession(null);
    await removeItem(STORAGE_KEYS.SESSION);
    clearCart();
    Alert.alert(
      '✅ Session Completed',
      `Bill paid! Grand Total: Rs ${data.grandTotal || 0}\n${data.orderCount || 0} orders completed.\n\nTablet is now ready for the next customer.`,
      [{ text: 'OK', style: 'default' }]
    );
  }, [clearCart]);

  const value = {
    activeSession,
    sessionLoading,
    hasActiveSession: Boolean(activeSession),
    startSession,
    endSession,
    autoEndSession,
  };

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSession must be used within SessionProvider');
  }
  return context;
}
