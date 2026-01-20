import './global.css';
import React from 'react';
import { StatusBar } from 'react-native';
import { AuthProvider } from './src/context/AuthContext';
import { SocketProvider } from './src/context/SocketContext';
import { CartProvider } from './src/context/CartContext';
import AppNavigator from './src/navigation/AppNavigator';

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <CartProvider>
          <StatusBar barStyle="light-content" backgroundColor="#0f0f0f" />
          <AppNavigator />
        </CartProvider>
      </SocketProvider>
    </AuthProvider>
  );
}
