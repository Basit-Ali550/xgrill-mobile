
import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { useCustomer } from '../context/CustomerContext';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

export default function ProfileScreen() {
  const { logout, user } = useAuth();
  const { activeCustomer, hasActiveCustomer, goBackToDashboard } = useCustomer();
  const navigation = useNavigation();

  const handleSwitchCustomer = () => {
    Alert.alert(
      "Switch Customer",
      "Go back to customer dashboard?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Yes, Switch", 
          onPress: () => {
            goBackToDashboard();
            navigation.navigate('Landing');
          }
        }
      ]
    );
  };

  const menuItems = [
    { icon: 'person-outline', label: 'Edit Profile' },
    { icon: 'location-outline', label: 'Delivery Address' },
    { icon: 'notifications-outline', label: 'Notifications' },
    { icon: 'shield-checkmark-outline', label: 'Privacy & Security' },
    { icon: 'help-circle-outline', label: 'Help & Support' },
  ];

  return (
    <SafeAreaView className="flex-1 bg-dark" edges={['top']}>
      {/* Custom Header */}
      <View className="px-4 py-3 bg-dark border-b border-dark-200">
        <Text className="text-white text-2xl font-bold">Profile</Text>
      </View>

      <ScrollView className="flex-1 bg-dark">
        <View className="items-center py-6 bg-dark-100 mb-6 rounded-b-[40px]">
          <View className="w-24 h-24 bg-dark-200 rounded-full items-center justify-center mb-4 border-2 border-primary">
            <Text className="text-4xl">😎</Text> 
          </View>
          <Text className="text-white text-xl font-bold">{user?.name || "User Name"}</Text>
          <Text className="text-gray-400 text-sm mt-1">{user?.email || "user@example.com"}</Text>
        </View>

        {/* Active Customer Card */}
        {hasActiveCustomer && activeCustomer && (
          <View className="mx-6 mb-4 bg-orange-500/10 rounded-2xl p-4 border border-orange-500/20">
            <View className="flex-row items-center mb-3">
              <View className="w-10 h-10 bg-orange-500/20 rounded-full items-center justify-center">
                <Ionicons name="person-circle" size={24} color="#f97316" />
              </View>
              <View className="ml-3 flex-1">
                <Text className="text-white font-bold text-base">{activeCustomer.name}</Text>
                {activeCustomer.phone ? (
                  <Text className="text-gray-400 text-xs">{activeCustomer.phone}</Text>
                ) : null}
              </View>
              <View className="bg-green-500/20 px-2 py-1 rounded-full">
                <Text className="text-green-400 text-[10px] font-bold">ACTIVE</Text>
              </View>
            </View>
            
            <TouchableOpacity 
              className="bg-dark-300 rounded-xl py-3 flex-row items-center justify-center border border-dark-400"
              onPress={handleSwitchCustomer}
            >
              <Ionicons name="swap-horizontal" size={20} color="#fff" />
              <Text className="text-white font-bold ml-2">
                Switch Customer
              </Text>
            </TouchableOpacity>
          </View>
        )}

      <View className="px-6 space-y-4">
        {menuItems.map((item, index) => (
          <TouchableOpacity 
            key={index}
            className="flex-row items-center bg-dark-200 p-4 rounded-xl active:bg-dark-300"
          >
            <View className="w-10 h-10 bg-dark-300 rounded-full items-center justify-center mr-4 text-primary">
               <Ionicons name={item.icon} size={20} color="#f97316" />
            </View>
            <Text className="text-white font-semibold text-lg flex-1">{item.label}</Text>
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </TouchableOpacity>
        ))}

        <TouchableOpacity 
          className="flex-row items-center bg-red-500/10 p-4 rounded-xl mt-6 border border-red-500/20 active:bg-red-500/20"
          onPress={logout}
        >
           <View className="w-10 h-10 bg-red-500/20 rounded-full items-center justify-center mr-4">
               <Ionicons name="log-out-outline" size={20} color="#ef4444" />
            </View>
          <Text className="text-red-500 font-bold text-lg">Log Out</Text>
        </TouchableOpacity>
      </View>
      
      <View className="h-10" />
    </ScrollView>
    </SafeAreaView>
  );
}
