import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useSocket } from '../context/SocketContext';

const statusColors = {
  PENDING: '#eab308',
  ACCEPTED: '#3b82f6',
  PREPARING: '#8b5cf6',
  OUT_FOR_DELIVERY: '#f97316',
  DELIVERED: '#22c55e',
  CANCELLED: '#ef4444',
};

const statusLabels = {
  PENDING: 'Pending',
  ACCEPTED: 'Accepted',
  PREPARING: 'Preparing',
  OUT_FOR_DELIVERY: 'On the Way',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

export default function OrdersScreen() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { socket, isConnected } = useSocket();

  // Fetch orders via Socket.io on mount
  useEffect(() => {
    if (socket && isConnected) {
      fetchOrdersViaSocket();
    }
  }, [socket, isConnected]);

  // Listen for real-time order updates
  useEffect(() => {
    if (!socket) return;

    // Listen for order status updates (global)
    socket.on('order_status_update', (data) => {
      console.log('📦 Order status update:', data);
      setOrders((prev) =>
        prev.map((order) =>
          order.id === data.orderId ? { ...order, status: data.status } : order
        )
      );
    });

    // Listen for user-specific order updates
    socket.on('my_order_updated', (data) => {
      console.log('📦 My order updated:', data);
      setOrders((prev) =>
        prev.map((order) =>
          order.id === data.orderId ? { ...order, status: data.status } : order
        )
      );
    });

    // Listen for new order placed confirmation
    socket.on('new_order', (order) => {
      console.log('🆕 New order received:', order);
      setOrders((prev) => [order, ...prev]);
    });

    return () => {
      socket.off('order_status_update');
      socket.off('my_order_updated');
      socket.off('new_order');
    };
  }, [socket]);

  // Fetch orders via Socket.io
  const fetchOrdersViaSocket = useCallback(() => {
    if (!socket || !isConnected) {
      setLoading(false);
      setRefreshing(false);
      return;
    }

    socket.emit('get_my_orders', {}, (response) => {
      if (response.success) {
        setOrders(response.orders || []);
      } else {
        console.error('Error fetching orders:', response.message);
      }
      setLoading(false);
      setRefreshing(false);
    });
  }, [socket, isConnected]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchOrdersViaSocket();
  }, [fetchOrdersViaSocket]);

  // Cancel order via Socket.io
  const handleCancelOrder = (orderId) => {
    Alert.alert('Cancel Order', 'Are you sure you want to cancel this order?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Yes, Cancel',
        style: 'destructive',
        onPress: () => {
          if (socket && isConnected) {
            socket.emit('cancel_order', { orderId }, (response) => {
              if (response.success) {
                setOrders((prev) =>
                  prev.map((order) =>
                    order.id === orderId
                      ? { ...order, status: 'CANCELLED' }
                      : order
                  )
                );
              } else {
                Alert.alert('Error', response.message || 'Failed to cancel order');
              }
            });
          }
        },
      },
    ]);
  };

  const renderOrder = ({ item }) => {
    const statusColor = statusColors[item.status] || '#888';
    const canCancel = item.status === 'PENDING';

    return (
      <View className="bg-dark-100 rounded-2xl p-4 mb-4 border border-dark-200">
        {/* Header */}
        <View className="flex-row justify-between items-center mb-4">
          <Text className="text-primary font-bold">{item.orderNumber}</Text>
          <View
            className="flex-row items-center px-3 py-1 rounded-full"
            style={{ backgroundColor: statusColor + '20' }}
          >
            <View
              className="w-2 h-2 rounded-full mr-2"
              style={{ backgroundColor: statusColor }}
            />
            <Text style={{ color: statusColor }} className="text-xs font-semibold">
              {statusLabels[item.status] || item.status}
            </Text>
          </View>
        </View>

        {/* Items */}
        <View className="border-t border-dark-200 pt-3">
          {item.items?.map((orderItem, index) => (
            <View
              key={orderItem.id || index}
              className="flex-row justify-between mb-2"
            >
              <Text className="text-white">
                {orderItem.product?.name || orderItem.productName} × {orderItem.quantity}
              </Text>
              <Text className="text-gray-400">
                Rs. {orderItem.price * orderItem.quantity}
              </Text>
            </View>
          ))}
        </View>

        {/* Footer */}
        <View className="flex-row justify-between items-center mt-3 pt-3 border-t border-dark-200">
          <Text className="text-gray-500 text-xs">
            {new Date(item.createdAt).toLocaleDateString('en-US', {
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Text>
          <View className="flex-row items-center">
            {canCancel && (
              <TouchableOpacity
                className="mr-3"
                onPress={() => handleCancelOrder(item.id)}
              >
                <Text className="text-red-500 text-sm">Cancel</Text>
              </TouchableOpacity>
            )}
            <Text className="text-primary font-bold">
              Total: Rs. {item.totalAmount}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View className="flex-1 justify-center items-center bg-dark">
        <ActivityIndicator size="large" color="#f97316" />
        <Text className="text-gray-400 mt-2">Loading orders...</Text>
      </View>
    );
  }

  if (!isConnected) {
    return (
      <View className="flex-1 justify-center items-center bg-dark px-6">
        <Text className="text-5xl mb-4">🔌</Text>
        <Text className="text-white text-xl font-bold mb-2">Offline</Text>
        <Text className="text-gray-400 text-center">
          Please check your connection to view orders
        </Text>
      </View>
    );
  }

  if (orders.length === 0) {
    return (
      <View className="flex-1 justify-center items-center bg-dark">
        <Text className="text-5xl mb-4">📋</Text>
        <Text className="text-white text-xl font-bold mb-2">No orders yet</Text>
        <Text className="text-gray-400">Your order history will appear here</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-dark">
      {/* Real-time indicator */}
      <View className="bg-green-500/10 px-4 py-2 flex-row items-center justify-center">
        <View className="w-2 h-2 rounded-full bg-green-500 mr-2" />
        <Text className="text-green-400 text-xs">Real-time updates active</Text>
      </View>

      <FlatList
        data={orders}
        keyExtractor={(item) => item.id}
        renderItem={renderOrder}
        contentContainerStyle={{ padding: 16 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#f97316"
          />
        }
      />
    </View>
  );
}
