import './global.css';
import React, { useEffect, useRef } from 'react';
import { StatusBar, LogBox } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { AuthProvider } from './src/context/AuthContext';
import { CustomerProvider } from './src/context/CustomerContext';
import { SocketProvider, setNavigationRef } from './src/context/SocketContext';
import AppNavigator from './src/navigation/AppNavigator';

// Ignore third-party library warnings
LogBox.ignoreLogs([
  'SafeAreaView has been deprecated',
]);

// 🔍 Global error handler to capture exact stack trace for debugging
const originalHandler = ErrorUtils.getGlobalHandler();
ErrorUtils.setGlobalHandler((error, isFatal) => {
  if (error && error.message && error.message.includes('customers')) {
    console.error('🚨🚨🚨 CAUGHT CUSTOMERS ERROR 🚨🚨🚨');
    console.error('Error message:', error.message);
    console.error('Stack trace:', error.stack);
  }
  if (originalHandler) {
    originalHandler(error, isFatal);
  }
});

export default function App() {
  const navigationRef = useRef(null);

  useEffect(() => {
    // Share the navigation ref with SocketContext for order_ready navigation
    setNavigationRef(navigationRef);
  }, []);

  return (
    <SafeAreaProvider>
      <NavigationContainer ref={navigationRef}>
        <AuthProvider>
          <SocketProvider>
            <CustomerProvider>
              <StatusBar barStyle="light-content" backgroundColor="#0f0f0f" />
              <AppNavigator />
            </CustomerProvider>
          </SocketProvider>
        </AuthProvider>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
