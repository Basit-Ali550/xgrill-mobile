// API Configuration
// Change API_URL based on your testing environment:
// For Android emulator use: 10.0.2.2
// For iOS simulator use: localhost
// For Real device use: Your computer's IP address (e.g., 192.168.10.2)

const DEV_API_URL = 'http://192.168.10.2:5000'; // Real device on same WiFi
// const DEV_API_URL = 'http://localhost:5000'; // iOS simulator and Expo Go (default)
// const DEV_API_URL = 'http://10.0.2.2:5000'; // Android emulator

export const API_URL = DEV_API_URL;
export const SOCKET_URL = DEV_API_URL;
export const API_BASE = `${DEV_API_URL}/api/v1`;
