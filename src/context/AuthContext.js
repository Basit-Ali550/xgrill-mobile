import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI, setAuthToken, setOnUnauthorized } from '../api/client';
import { STORAGE_KEYS, getItem, setItem, removeItem } from '../utils/storage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load stored auth on mount
  useEffect(() => {
    loadStoredAuth();
  }, []);

  // Register logout callback for API client (401 errors)
  useEffect(() => {
    setOnUnauthorized(logout);
  }, []);

  const loadStoredAuth = async () => {
    try {
      const storedToken = await getItem(STORAGE_KEYS.TOKEN);
      const storedUser = await getItem(STORAGE_KEYS.USER);

      if (storedToken && storedUser) {
        // Set token in axios first so the validation call is authenticated
        setAuthToken(storedToken);

        // Validate the token by calling /auth/me
        try {
          const response = await authAPI.getMe();
          const validatedUser = response.data?.data || storedUser;
          setToken(storedToken);
          setUser(validatedUser);
          console.log('✅ Token validated successfully');
        } catch (validationError) {
          // Token is invalid/expired or backend is unreachable — clear everything
          console.warn('⚠️ Stored token is invalid, clearing auth:', validationError.message);
          await removeItem(STORAGE_KEYS.TOKEN);
          await removeItem(STORAGE_KEYS.USER);
          setAuthToken(null);
          setToken(null);
          setUser(null);
        }
      }
    } catch (error) {
      console.error('Error loading auth:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Login function
  const login = async (email, password) => {
    const response = await authAPI.login(email, password);
    const { user: userData, token: authToken } = response.data.data;

    // Store in AsyncStorage
    await setItem(STORAGE_KEYS.TOKEN, authToken);
    await setItem(STORAGE_KEYS.USER, userData);

    // Set in axios
    setAuthToken(authToken);

    // Update state
    setToken(authToken);
    setUser(userData);

    return userData;
  };

  // Logout function
  const logout = async () => {
    await removeItem(STORAGE_KEYS.TOKEN);
    await removeItem(STORAGE_KEYS.USER);
    setAuthToken(null);
    setToken(null);
    setUser(null);
  };

  // Ensure boolean values
  const isAuthenticated = Boolean(token);
  const loading = Boolean(isLoading);

  const value = {
    user,
    token,
    loading,
    isAuthenticated,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
