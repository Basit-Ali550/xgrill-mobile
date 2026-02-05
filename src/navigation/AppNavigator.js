import React from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

// Screens
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import HomeScreen from '../screens/HomeScreen';
import CartScreen from '../screens/CartScreen';
import OrdersScreen from '../screens/OrdersScreen';
import ProfileScreen from '../screens/ProfileScreen';
import DealDetailScreen from '../screens/DealDetailScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// Loading Screen Component
function LoadingScreen() {
  return (
    <View className="flex-1 justify-center items-center bg-dark">
      <ActivityIndicator size="large" color="#f97316" />
      <Text className="text-white mt-4">Loading...</Text>
    </View>
  );
}

// Tab Icon component
function TabIcon({ icon, label, focused }) {
  return (
    <View className="items-center justify-center">
      <Text className={`text-xl mb-1 ${focused ? 'text-2xl' : ''}`}>{icon}</Text>
      <Text
        className={`text-xs ${focused ? 'text-primary font-bold' : 'text-gray-500'}`}
      >
        {label}
      </Text>
    </View>
  );
}

// Main Tab Navigator
function MainTabs() {
  const { itemCount } = useCart();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        headerStyle: { backgroundColor: '#0f0f0f' },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: 'bold' },
        tabBarStyle: {
          backgroundColor: '#0f0f0f',
          borderTopColor: '#2a2a2a',
          height: 60,
          paddingBottom: 10,
          paddingTop: 2,
        },
        tabBarActiveTintColor: '#f97316',
        tabBarInactiveTintColor: '#888',
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          title: 'XGrill',
          tabBarLabel: () => null,
          tabBarIcon: ({ focused }) => (
            <TabIcon icon="🍔" label="Menu" focused={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="Cart"
        component={CartScreen}
        options={{
          title: 'Cart',
          tabBarLabel: () => null,
          tabBarIcon: ({ focused }) => (
            <View>
              <TabIcon icon="🛒" label="Cart" focused={focused} />
              {itemCount > 0 && (
                <View className="absolute -top-1 -right-2 bg-primary rounded-full w-5 h-5 items-center justify-center">
                  <Text className="text-white text-xs font-bold">{itemCount}</Text>
                </View>
              )}
            </View>
          ),
        }}
      />
      <Tab.Screen
        name="Orders"
        component={OrdersScreen}
        options={{
          title: 'My Orders',
          tabBarLabel: () => null,
          tabBarIcon: ({ focused }) => (
            <TabIcon icon="📋" label="Orders" focused={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          title: 'Profile',
          tabBarLabel: () => null,
          tabBarIcon: ({ focused }) => (
            <TabIcon icon="👤" label="Profile" focused={focused} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

// Auth Stack Navigator
function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
    </Stack.Navigator>
  );
}

// Main App Navigator
export default function AppNavigator() {
  // NavigationContainer is now in App.js
  const { isAuthenticated, loading } = useAuth();

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {loading ? (
        // Loading screen
        <Stack.Screen name="Loading" component={LoadingScreen} />
      ) : isAuthenticated ? (
        <>
          <Stack.Screen name="Main" component={MainTabs} />
          <Stack.Screen name="DealDetail" component={DealDetailScreen} options={{ presentation: 'modal' }} />
        </>
      ) : (
        <Stack.Screen name="Auth" component={AuthStack} />
      )}
    </Stack.Navigator>
  );
}
