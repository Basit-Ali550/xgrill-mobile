import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { STORAGE_KEYS, getItem, setItem, removeItem } from '../utils/storage';
import { sessionsAPI } from '../api/client';
import { useCart } from './CartContext';

const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const [activeSession, setActiveSession] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const { clearCart } = useCart();

  // Load stored session on mount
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

  // Start a new customer session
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

  // End the current session (customer leaving)
  const endSession = useCallback(async () => {
    if (!activeSession) return null;
    
    try {
      const response = await sessionsAPI.end(activeSession.id);
      const result = response.data?.data;
      
      // Clear session state
      setActiveSession(null);
      await removeItem(STORAGE_KEYS.SESSION);
      
      // Clear the cart for the new customer
      clearCart();
      
      return result; // Contains grandTotal, orders, etc.
    } catch (error) {
      console.error('Error ending session:', error);
      // Even if API fails, clear local state
      setActiveSession(null);
      await removeItem(STORAGE_KEYS.SESSION);
      clearCart();
      throw error;
    }
  }, [activeSession, clearCart]);

  const value = {
    activeSession,
    sessionLoading,
    hasActiveSession: Boolean(activeSession),
    startSession,
    endSession,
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
