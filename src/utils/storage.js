import AsyncStorage from '@react-native-async-storage/async-storage';

// Storage keys
export const STORAGE_KEYS = {
  TOKEN: '@xgrill_token',
  USER: '@xgrill_user',
  SESSION: '@xgrill_session',
};

// Get item from storage
export const getItem = async (key) => {
  try {
    const value = await AsyncStorage.getItem(key);
    if (!value || value === 'undefined' || value === 'null') {
      return null;
    }
    
    try {
      return JSON.parse(value);
    } catch (parseError) {
      console.error('Storage parse error:', parseError);
      // If parsing fails, return null instead of the raw string
      return null;
    }
  } catch (error) {
    console.error('Storage getItem error:', error);
    return null;
  }
};

// Set item in storage
export const setItem = async (key, value) => {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error('Storage setItem error:', error);
    return false;
  }
};

// Remove item from storage
export const removeItem = async (key) => {
  try {
    await AsyncStorage.removeItem(key);
    return true;
  } catch (error) {
    console.error('Storage removeItem error:', error);
    return false;
  }
};

// Clear all storage
export const clearStorage = async () => {
  try {
    await AsyncStorage.clear();
    return true;
  } catch (error) {
    console.error('Storage clear error:', error);
    return false;
  }
};
