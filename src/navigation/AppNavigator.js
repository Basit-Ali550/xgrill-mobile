import React from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../context/AuthContext';
import { useCustomer } from '../context/CustomerContext';

// Screens
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import MenuScreen from '../screens/MenuScreen'; // Was HomeScreen
import CartScreen from '../screens/CartScreen';
import OrdersScreen from '../screens/OrdersScreen';
import ProfileScreen from '../screens/ProfileScreen';
import DealDetailScreen from '../screens/DealDetailScreen';
import LandingScreen from '../screens/LandingScreen';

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
function TabIcon({ name, label, focused }) {
  return (
    <View className="items-center justify-center pt-2">
      <Ionicons 
        name={name} 
        size={24} 
        color={focused ? '#f97316' : '#9ca3af'} 
      />
      <Text
        className={`text-xs mt-1 ${focused ? 'text-primary font-bold' : 'text-gray-500'}`}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

// Main Tab Navigator
function MainTabs() {
  const { itemCount } = useCustomer();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#0f0f0f',
          borderTopColor: '#2a2a2a',
          height: 60,
          paddingBottom: 8,
          paddingTop: 0,
        },
        tabBarShowLabel: false,
        tabBarActiveTintColor: '#f97316',
        tabBarInactiveTintColor: '#888',
      }}
    >
      <Tab.Screen
        name="Home"
        component={LandingScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon name={focused ? "home" : "home-outline"} label="Home" focused={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="Menu"
        component={MenuScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon name={focused ? "restaurant" : "restaurant-outline"} label="Menu" focused={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="Cart"
        component={CartScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <View>
              <TabIcon name={focused ? "cart" : "cart-outline"} label="Cart" focused={focused} />
              {itemCount > 0 && (
                <View className="absolute top-1 -right-2 bg-primary rounded-full w-5 h-5 items-center justify-center border border-dark">
                  <Text className="text-white text-[10px] font-bold">{itemCount}</Text>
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
          tabBarIcon: ({ focused }) => (
            <TabIcon name={focused ? "receipt" : "receipt-outline"} label="Orders" focused={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon name={focused ? "person" : "person-outline"} label="Profile" focused={focused} />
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
  const { isAuthenticated, loading } = useAuth();

  return (
    <Stack.Navigator 
      screenOptions={{ 
        headerShown: false,
        animation: 'fade',
      }}
    >
      {loading ? (
        <Stack.Screen name="Loading" component={LoadingScreen} />
      ) : isAuthenticated ? (
        <>
          <Stack.Screen name="Landing" component={LandingScreen} />
          <Stack.Screen name="Main" component={MainTabs} />
          <Stack.Screen 
            name="DealDetail" 
            component={DealDetailScreen} 
            options={{ presentation: 'modal', animation: 'slide_from_bottom' }} 
          />
        </>
      ) : (
        <Stack.Screen name="Auth" component={AuthStack} />
      )}
    </Stack.Navigator>
  );
}

