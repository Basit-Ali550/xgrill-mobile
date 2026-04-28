// Use EXPO_PUBLIC_ variables for client-side access
const DEV_API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.10.5:5000';

export const API_URL = DEV_API_URL;
export const SOCKET_URL = process.env.EXPO_PUBLIC_SOCKET_URL || DEV_API_URL;
export const APP_NAME = process.env.EXPO_PUBLIC_APP_NAME || 'XGrill';
export const API_BASE = `${DEV_API_URL}/api/v1`;
