import './global.css';
import React, { useEffect } from 'react';
import { StatusBar, LogBox } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { AuthProvider } from './src/context/AuthContext';
import { CartProvider } from './src/context/CartContext';
import { SessionProvider } from './src/context/SessionContext';
import { SocketProvider } from './src/context/SocketContext';
import AppNavigator from './src/navigation/AppNavigator';

// Ignore third-party library warnings
LogBox.ignoreLogs([
  'SafeAreaView has been deprecated',
]);

export default function App() {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <AuthProvider>
          <SocketProvider>
            <CartProvider>
              <SessionProvider>
                <StatusBar barStyle="light-content" backgroundColor="#0f0f0f" />
                <AppNavigator />
              </SessionProvider>
            </CartProvider>
          </SocketProvider>
        </AuthProvider>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
