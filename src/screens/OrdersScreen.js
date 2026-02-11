
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, RefreshControl, ActivityIndicator } from 'react-native';
import { ordersAPI, sessionsAPI } from '../api/client';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSession } from '../context/SessionContext';
import { useSocket } from '../context/SocketContext';

export default function OrdersScreen() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [grandTotal, setGrandTotal] = useState(0);
  const { activeSession, hasActiveSession, autoEndSession } = useSession();
  const { socket, isConnected } = useSocket();

  const fetchOrders = async () => {
    try {
      setError(null);
      
      if (hasActiveSession && activeSession?.id) {
        // Fetch session orders (grouped by customer)
        const res = await sessionsAPI.get(activeSession.id);
        const sessionData = res.data?.data;
        setOrders(sessionData?.orders || []);
        setGrandTotal(sessionData?.grandTotal || 0);
      } else {
        // No active session — clear data for next customer
        setOrders([]);
        setGrandTotal(0);
      }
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
  }, [activeSession]);

  // ─── Real-time socket listeners ───────────────────────────
  useEffect(() => {
    if (!socket) return;

    // When admin updates any order status
    const handleStatusUpdate = (data) => {
      console.log('📡 Real-time status update:', data);
      setOrders(prev => 
        prev.map(order => 
          order.id === data.orderId 
            ? { ...order, status: data.status }
            : order
        )
      );
      fetchOrders(); // Ensure sync
    };

    // When our own order is updated (more specific)
    const handleMyOrderUpdate = (data) => {
      console.log('📡 My order updated:', data);
      setOrders(prev => 
        prev.map(order =>
          order.id === data.orderId
            ? { ...order, status: data.status }
            : order
        )
      );
      fetchOrders(); // Ensure sync
    };

    // When a new order is received
    const handleNewOrder = (order) => {
      console.log('📡 New order received:', order);
      // Only add if belongs to our session
      if (hasActiveSession && order.sessionId === activeSession?.id) {
        setOrders(prev => {
          if (prev.find(o => o.id === order.id)) return prev;
          return [order, ...prev];
        });
        setGrandTotal(prev => prev + (order.totalAmount || 0));
        fetchOrders(); // Ensure sync
      }
    };

    socket.on('order_status_update', handleStatusUpdate);
    socket.on('my_order_updated', handleMyOrderUpdate);
    socket.on('new_order', handleNewOrder);

    // Session completed by admin (all orders paid)
    const handleSessionCompleted = (data) => {
      console.log('🏁 Session completed:', data);
      if (hasActiveSession && data.sessionId === activeSession?.id) {
        // Auto-end session on mobile
        autoEndSession(data);
      }
    };
    socket.on('session_completed', handleSessionCompleted);

    return () => {
      socket.off('order_status_update', handleStatusUpdate);
      socket.off('my_order_updated', handleMyOrderUpdate);
      socket.off('new_order', handleNewOrder);
      socket.off('session_completed', handleSessionCompleted);
    };
  }, [socket, hasActiveSession, activeSession]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchOrders();
  };

  const getStatusConfig = (status) => {
    switch (status?.toUpperCase()) {
      case 'DELIVERED':
        return { color: 'text-green-500', bg: 'bg-green-500/10', icon: 'checkmark-circle', label: 'Delivered' };
      case 'COMPLETED':
        return { color: 'text-teal-500', bg: 'bg-teal-500/10', icon: 'checkmark-done-circle', label: 'Completed' };
      case 'CANCELLED':
        return { color: 'text-red-500', bg: 'bg-red-500/10', icon: 'close-circle', label: 'Cancelled' };
      case 'PENDING':
        return { color: 'text-orange-500', bg: 'bg-orange-500/10', icon: 'time', label: 'Pending' };
      case 'PREPARING':
        return { color: 'text-blue-500', bg: 'bg-blue-500/10', icon: 'flame', label: 'Preparing' };
      case 'PREPARED':
        return { color: 'text-purple-500', bg: 'bg-purple-500/10', icon: 'checkmark-done', label: 'Ready' };
      case 'OUT_FOR_DELIVERY':
        return { color: 'text-cyan-500', bg: 'bg-cyan-500/10', icon: 'bicycle', label: 'On the Way' };
      default:
        return { color: 'text-gray-400', bg: 'bg-gray-500/10', icon: 'help-circle', label: status || 'Unknown' };
    }
  };

  const renderItem = ({ item }) => {
    const statusConfig = getStatusConfig(item.status);
    
    return (
      <View className="bg-dark-200 rounded-xl mb-4 p-4 border border-dark-300">
        <View className="flex-row justify-between items-center mb-3 border-b border-dark-300 pb-3">
          <View>
            <Text className="text-white font-bold text-base">Order #{item.orderNumber || (item.id ? item.id.toString().slice(-6) : '???')}</Text>
            <Text className="text-gray-400 text-xs">
              {item.createdAt ? format(new Date(item.createdAt), 'MMM dd, yyyy • hh:mm a') : 'Unknown Date'}
            </Text>
          </View>
          {/* Status Badge */}
          <View className={`flex-row items-center ${statusConfig.bg} px-3 py-1.5 rounded-full`}>
            <Ionicons name={statusConfig.icon} size={14} color={statusConfig.color === 'text-green-500' ? '#22c55e' : statusConfig.color === 'text-red-500' ? '#ef4444' : statusConfig.color === 'text-orange-500' ? '#f97316' : statusConfig.color === 'text-blue-500' ? '#3b82f6' : statusConfig.color === 'text-purple-500' ? '#a855f7' : statusConfig.color === 'text-cyan-500' ? '#06b6d4' : '#9ca3af'} />
            <Text className={`font-bold text-xs ml-1 ${statusConfig.color}`}>{statusConfig.label}</Text>
          </View>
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
          <Text className="text-gray-400 text-sm">Order Total</Text>
          <Text className="text-primary font-bold text-lg">Rs. {(item.totalAmount || item.total || 0).toFixed(2)}</Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-dark" edges={['top']}>
      <View className="px-4 py-3 bg-dark border-b border-dark-200 mb-2">
        <View className="flex-row justify-between items-center">
          <View>
            <Text className="text-white text-2xl font-bold">My Orders</Text>
            {hasActiveSession && (
              <Text className="text-orange-400 text-xs mt-1">
                Session: {activeSession.customerName} • {activeSession.customerPhone}
              </Text>
            )}
          </View>
          {/* Connection indicator */}
          <View className={`flex-row items-center ${isConnected ? 'bg-green-500/10' : 'bg-red-500/10'} px-2 py-1 rounded-full`}>
            <View className={`w-2 h-2 rounded-full mr-1 ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
            <Text className={`text-[10px] font-bold ${isConnected ? 'text-green-500' : 'text-red-500'}`}>
              {isConnected ? 'LIVE' : 'OFFLINE'}
            </Text>
          </View>
        </View>
      </View>

      {/* Grand Total Banner */}
      {hasActiveSession && orders.length > 0 && (
        <View className="mx-4 mb-3 bg-orange-500/10 rounded-xl px-4 py-3 border border-orange-500/20">
          <View className="flex-row justify-between items-center">
            <View className="flex-row items-center">
              <Ionicons name="receipt" size={18} color="#f97316" />
              <Text className="text-orange-400 font-bold text-sm ml-2">
                Total Bill ({orders.length} order{orders.length > 1 ? 's' : ''})
              </Text>
            </View>
            <Text className="text-orange-400 font-extrabold text-xl">
              Rs. {grandTotal.toFixed(0)}
            </Text>
          </View>
        </View>
      )}
      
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
                <Text className="text-gray-500 mt-4">No orders yet</Text>
                {hasActiveSession && (
                  <Text className="text-gray-600 text-xs mt-1">Place your first order from the menu!</Text>
                )}
              </View>
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
}
