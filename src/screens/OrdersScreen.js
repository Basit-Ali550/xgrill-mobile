
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, RefreshControl, ActivityIndicator } from 'react-native';
import { ordersAPI } from '../api/client';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function OrdersScreen() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const fetchOrders = async () => {
    try {
      setError(null);
      const res = await ordersAPI.getMyOrders();
      setOrders(res.data?.data || []);
    } catch (err) {
      console.error("Error fetching orders:", err);
      setError("Failed to load orders. Please pull to refresh.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchOrders();
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'completed': 
      case 'delivered':
        return 'text-green-500';
      case 'cancelled': return 'text-red-500';
      case 'pending': return 'text-orange-500';
      case 'processing': 
      case 'accepted':
      case 'preparing':
      case 'out_for_delivery':
        return 'text-blue-500';
      default: return 'text-gray-400';
    }
  };

  const renderItem = ({ item }) => (
    <View className="bg-dark-200 rounded-xl mb-4 p-4 border border-dark-300">
      <View className="flex-row justify-between items-center mb-3 border-b border-dark-300 pb-3">
        <View>
          <Text className="text-white font-bold text-base">Order #{item.orderNumber || (item.id ? item.id.toString().slice(-6) : '???')}</Text>
          <Text className="text-gray-400 text-xs">
            {item.createdAt ? format(new Date(item.createdAt), 'MMM dd, yyyy • hh:mm a') : 'Unknown Date'}
          </Text>
        </View>
        <Text className={`font-bold ${getStatusColor(item.status)}`}>{item.status ? item.status.replace(/_/g, ' ') : 'PENDING'}</Text>
      </View>

      <View className="mb-3">
        {(item.items || []).map((orderItem, index) => {
           const product = orderItem.product || orderItem.deal; 
           const name = product?.name || "Unknown Item";
           const qty = orderItem.quantity || 1;
           const price = orderItem.price || product?.basePrice || product?.dealPrice || 0;
           
           return (
             <View key={index} className="flex-row justify-between mb-1">
               <Text className="text-gray-300 text-sm flex-1 mr-2">{qty}x {name}</Text>
               <Text className="text-gray-400 text-sm">Rs. {(price * qty).toFixed(2)}</Text>
             </View>
           );
        })}
      </View>

      <View className="flex-row justify-between pt-2 border-t border-dark-300 items-center">
        <Text className="text-gray-400 text-sm">Total Amount</Text>
        <Text className="text-primary font-bold text-lg">Rs. {(item.totalAmount || item.total || 0).toFixed(2)}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-dark" edges={['top']}>
      <View className="px-4 py-3 bg-dark border-b border-dark-200 mb-2">
        <Text className="text-white text-2xl font-bold">My Orders</Text>
      </View>
      
      <View className="px-4 flex-1"> 
        {error ? (
          <View className="flex-1 justify-center items-center">
            <Ionicons name="alert-circle-outline" size={50} color="#ef4444" />
            <Text className="text-red-500 mt-4 text-center">{error}</Text>
            <Text className="text-gray-500 mt-2 text-xs text-center">Check your connection or try again later</Text>
          </View>
        ) : loading && !refreshing ? (
          <View className="flex-1 justify-center items-center">
            <ActivityIndicator size="large" color="#f97316" />
          </View>
        ) : (
          <FlatList
            data={orders}
            renderItem={renderItem}
            keyExtractor={(item) => (item._id || item.id).toString()}
            refreshControl={
               <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#f97316" />
            }
            ListEmptyComponent={
              <View className="flex-1 items-center justify-center mt-12">
                <Ionicons name="receipt-outline" size={50} color="#333" />
                <Text className="text-gray-500 mt-4">No past orders</Text>
              </View>
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
}
