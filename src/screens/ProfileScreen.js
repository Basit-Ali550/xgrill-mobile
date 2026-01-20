import React from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const { isConnected } = useSocket();

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: logout,
      },
    ]);
  };

  return (
    <View className="flex-1 bg-dark p-6">
      {/* Profile Header */}
      <View className="items-center mb-8 mt-4">
        <View className="w-24 h-24 rounded-full bg-primary justify-center items-center mb-4">
          <Text className="text-white text-4xl font-bold">
            {user?.name?.charAt(0).toUpperCase() || '?'}
          </Text>
        </View>
        <Text className="text-white text-2xl font-bold">{user?.name}</Text>
        <Text className="text-gray-400">{user?.email}</Text>
        
        {/* Connection Status */}
        <View className="flex-row items-center mt-3">
          <View
            className={`w-2 h-2 rounded-full mr-2 ${
              isConnected ? 'bg-green-500' : 'bg-red-500'
            }`}
          />
          <Text className="text-gray-500 text-xs">
            {isConnected ? 'Real-time connected' : 'Offline'}
          </Text>
        </View>
      </View>

      {/* Info Section */}
      <View className="bg-dark-100 rounded-2xl p-4 mb-6">
        <View className="flex-row justify-between py-3 border-b border-dark-200">
          <Text className="text-gray-400">Phone</Text>
          <Text className="text-white">{user?.phone || 'Not set'}</Text>
        </View>
        <View className="flex-row justify-between py-3 border-b border-dark-200">
          <Text className="text-gray-400">Role</Text>
          <Text className="text-white capitalize">{user?.role?.toLowerCase()}</Text>
        </View>
        <View className="flex-row justify-between py-3">
          <Text className="text-gray-400">Member since</Text>
          <Text className="text-white">
            {user?.createdAt
              ? new Date(user.createdAt).toLocaleDateString('en-US', {
                  month: 'short',
                  year: 'numeric',
                })
              : 'N/A'}
          </Text>
        </View>
      </View>

      {/* App Info */}
      <View className="bg-dark-100 rounded-2xl p-4 mb-6">
        <View className="flex-row justify-between py-3 border-b border-dark-200">
          <Text className="text-gray-400">App Version</Text>
          <Text className="text-white">1.0.0</Text>
        </View>
        <View className="flex-row justify-between py-3">
          <Text className="text-gray-400">Built with</Text>
          <Text className="text-white">Expo + NativeWind</Text>
        </View>
      </View>

      {/* Logout Button */}
      <TouchableOpacity
        className="bg-red-500 p-4 rounded-xl items-center"
        onPress={handleLogout}
      >
        <Text className="text-white text-lg font-semibold">Logout</Text>
      </TouchableOpacity>
    </View>
  );
}
