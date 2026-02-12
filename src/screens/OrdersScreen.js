
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, FlatList, RefreshControl, ActivityIndicator, Alert, TouchableOpacity } from 'react-native';
import { ordersAPI } from '../api/client';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCustomer } from '../context/CustomerContext';
import { useSocket } from '../context/SocketContext';
import { useNavigation } from '@react-navigation/native';

import NewCustomerModal from '../components/NewCustomerModal';

export default function OrdersScreen() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [expandedCustomer, setExpandedCustomer] = useState(null);
  const [showNewCustomerModal, setShowNewCustomerModal] = useState(false);
  const { customers, switchCustomer, hasActiveCustomer } = useCustomer();
  const { socket, isConnected } = useSocket();
  const navigation = useNavigation();

  const fetchOrders = async () => {
    try {
      setError(null);
      const res = await ordersAPI.getMyOrders();
      const allOrders = res.data?.data || [];
      setOrders(allOrders);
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

  // ─── Real-time socket listeners ───────────────────────────
  useEffect(() => {
    if (!socket) return;

    const handleStatusUpdate = (data) => {
      setOrders(prev => 
        prev.map(order => 
          order.id === data.orderId 
            ? { ...order, status: data.status }
            : order
        )
      );
    };

    const handleNewOrder = (order) => {
      setOrders(prev => {
        if (prev.find(o => o.id === order.id)) return prev;
        return [order, ...prev];
      });
    };

    socket.on('order_status_update', handleStatusUpdate);
    socket.on('my_order_updated', handleStatusUpdate);
    socket.on('new_order', handleNewOrder);

    return () => {
      socket.off('order_status_update', handleStatusUpdate);
      socket.off('my_order_updated', handleStatusUpdate);
      socket.off('new_order', handleNewOrder);
    };
  }, [socket]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchOrders();
  };

  const handleRemoveItem = async (orderId, itemId, createdAt) => {
    const timeDiff = Date.now() - new Date(createdAt).getTime();
    const threeMinutes = 3 * 60 * 1000;

    if (timeDiff > threeMinutes) {
      Alert.alert("Time Limit Exceeded", "You cannot remove items after 3 minutes of order placement.");
      return;
    }

    Alert.alert(
      "Remove Item",
      "Are you sure you want to remove this item?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Remove", 
          style: "destructive", 
          onPress: async () => {
            try {
              setLoading(true);
              await ordersAPI.deleteItem(orderId, itemId);
              fetchOrders();
              Alert.alert("Success", "Item removed successfully.");
            } catch (err) {
              console.error("Remove item error:", err);
              Alert.alert("Error", err.message || "Failed to remove item.");
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const handleAddItems = (customerName, customerPhone) => {
    // Find local customer by name and switch to them
    const localCustomer = customers.find(c => c.name === customerName);
    
    if (localCustomer) {
      switchCustomer(localCustomer.id);
    } else {
      // If customer not in local list (e.g. app restart), add them back/revive session
      // addCustomer sets active ID automatically
      addCustomer(customerName, customerPhone || '');
    }
    navigation.navigate('Menu');
  };

  const getStatusConfig = (status) => {
    switch (status?.toUpperCase()) {
      case 'DELIVERED':
        return { color: '#22c55e', bg: 'bg-green-500/10', icon: 'checkmark-circle', label: 'Delivered', textColor: 'text-green-500' };
      case 'COMPLETED':
        return { color: '#14b8a6', bg: 'bg-teal-500/10', icon: 'checkmark-done-circle', label: 'Completed', textColor: 'text-teal-500' };
      case 'CANCELLED':
        return { color: '#ef4444', bg: 'bg-red-500/10', icon: 'close-circle', label: 'Cancelled', textColor: 'text-red-500' };
      case 'PENDING':
        return { color: '#f97316', bg: 'bg-orange-500/10', icon: 'time', label: 'Pending', textColor: 'text-orange-500' };
      case 'PREPARING':
        return { color: '#3b82f6', bg: 'bg-blue-500/10', icon: 'flame', label: 'Preparing', textColor: 'text-blue-500' };
      case 'PREPARED':
        return { color: '#a855f7', bg: 'bg-purple-500/10', icon: 'checkmark-done', label: 'Ready', textColor: 'text-purple-500' };
      case 'OUT_FOR_DELIVERY':
        return { color: '#06b6d4', bg: 'bg-cyan-500/10', icon: 'bicycle', label: 'On the Way', textColor: 'text-cyan-500' };
      default:
        return { color: '#9ca3af', bg: 'bg-gray-500/10', icon: 'help-circle', label: status || 'Unknown', textColor: 'text-gray-400' };
    }
  };

  // ─── Group orders by customerName ─────────────────────────
  const groupedOrders = useMemo(() => {
    const groups = {};
    orders.forEach(order => {
      const key = order.customerName || 'Unknown Customer';
      if (!groups[key]) {
        groups[key] = {
          customerName: key,
          customerPhone: order.customerPhone || order.phone || '',
          orders: [],
          grandTotal: 0,
        };
      }
      groups[key].orders.push(order);
      groups[key].grandTotal += order.totalAmount || 0;
    });

    // Sort groups: most recent order first
    return Object.values(groups).sort((a, b) => {
      const aLatest = Math.max(...a.orders.map(o => new Date(o.createdAt).getTime()));
      const bLatest = Math.max(...b.orders.map(o => new Date(o.createdAt).getTime()));
      return bLatest - aLatest;
    });
  }, [orders]);

  const renderOrderItems = (order) => {
    return (order.items || []).map((orderItem, index) => {
      const product = orderItem.product || orderItem.deal;
      const name = product?.name || "Unknown Item";
      const qty = orderItem.quantity || 1;
      const price = orderItem.price || product?.basePrice || product?.dealPrice || 0;

      return (
        <View key={`${order.id}-${index}`} className="flex-row justify-between items-center mb-1.5">
          <View className="flex-1 mr-2">
            <Text className="text-gray-300 text-sm">{qty}x {name}</Text>
          </View>
          <Text className="text-gray-500 text-xs">Rs. {(price * qty).toFixed(0)}</Text>
          
          {/* Remove Button (Only if < 3 mins and order not terminal) */}
          {(() => {
            const timeDiff = Date.now() - new Date(order.createdAt).getTime();
            const isExpired = timeDiff > 3 * 60 * 1000;
            if (['COMPLETED', 'CANCELLED', 'DELIVERED', 'OUT_FOR_DELIVERY'].includes(order.status)) return null;
            return (
              <TouchableOpacity 
                onPress={() => handleRemoveItem(order.id, orderItem.id, order.createdAt)}
                className={`p-1.5 rounded-full ml-2 ${isExpired ? 'bg-gray-800' : 'bg-red-500/10'}`}
                disabled={isExpired}
              >
                <Ionicons name="trash-outline" size={12} color={isExpired ? '#555' : '#ef4444'} />
              </TouchableOpacity>
            );
          })()}
        </View>
      );
    });
  };

  const renderCustomerCard = ({ item: group }) => {
    const isExpanded = expandedCustomer === group.customerName;
    const customerInList = customers.some(c => c.name === group.customerName);

    return (
      <View className="bg-dark-200 rounded-xl mb-4 border border-dark-300 overflow-hidden">
        {/* Customer Header */}
        <TouchableOpacity 
          className="p-4 flex-row justify-between items-center"
          onPress={() => setExpandedCustomer(isExpanded ? null : group.customerName)}
          activeOpacity={0.7}
        >
          <View className="flex-1">
            <View className="flex-row items-center mb-1">
              <Ionicons name="person-circle" size={22} color="#f97316" />
              <Text className="text-white font-bold text-lg ml-2">{group.customerName}</Text>
            </View>
            {group.customerPhone ? (
              <Text className="text-gray-500 text-xs ml-7">📞 {group.customerPhone}</Text>
            ) : null}
            <Text className="text-gray-500 text-xs ml-7 mt-1">
              {group.orders.length} order{group.orders.length > 1 ? 's' : ''}
            </Text>
          </View>

          <View className="flex-row items-center gap-3">
            {/* Add Button (Always visible) */}
            <TouchableOpacity
              onPress={(e) => {
                e.stopPropagation();
                handleAddItems(group.customerName, group.customerPhone);
              }}
              className="bg-primary/20 p-2 rounded-full"
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="add" size={20} color="#f97316" />
            </TouchableOpacity>

            <View className="items-end">
              <Text className="text-primary font-extrabold text-xl">
                Rs. {group.grandTotal.toFixed(0)}
              </Text>
              <Ionicons 
                name={isExpanded ? "chevron-up" : "chevron-down"} 
                size={18} 
                color="#666" 
                style={{ alignSelf: 'flex-end', marginTop: 4 }}
              />
            </View>
          </View>
        </TouchableOpacity>

        {/* Expanded: Orders List */}
        {isExpanded && (
          <View className="border-t border-dark-300">
            {group.orders.map((order, orderIndex) => {
              const statusConfig = getStatusConfig(order.status);
              return (
                <View key={order.id} className={`p-4 ${orderIndex > 0 ? 'border-t border-dark-400' : ''}`}>
                  {/* Order Header */}
                  <View className="flex-row justify-between items-center mb-2">
                    <View>
                      <Text className="text-white font-bold text-sm">
                        Order #{order.orderNumber || (order.id ? order.id.toString().slice(-6) : '???')}
                      </Text>
                      <Text className="text-gray-500 text-[10px]">
                        {order.createdAt ? format(new Date(order.createdAt), 'MMM dd • hh:mm a') : ''}
                      </Text>
                    </View>
                    <View className={`flex-row items-center ${statusConfig.bg} px-2.5 py-1 rounded-full`}>
                      <Ionicons name={statusConfig.icon} size={12} color={statusConfig.color} />
                      <Text className={`font-bold text-[10px] ml-1 ${statusConfig.textColor}`}>
                        {statusConfig.label}
                      </Text>
                    </View>
                  </View>

                  {/* Items */}
                  <View className="mb-2">
                    {renderOrderItems(order)}
                  </View>

                  {/* Order Total */}
                  <View className="flex-row justify-between pt-2 border-t border-dark-400">
                    <Text className="text-gray-500 text-xs">Order Total</Text>
                    <Text className="text-primary font-bold text-sm">
                      Rs. {(order.totalAmount || 0).toFixed(0)}
                    </Text>
                  </View>
                </View>
              );
            })}

            {/* Add Items Button */}
            <TouchableOpacity 
              className="border-t border-dark-300 p-3 flex-row justify-center items-center bg-primary/5"
              onPress={() => handleAddItems(group.customerName, group.customerPhone)}
            >
              <Ionicons name="add-circle" size={18} color="#f97316" />
              <Text className="text-primary font-bold text-sm ml-2">Add More Items</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-dark" edges={['top']}>
      <View className="px-4 py-3 bg-dark border-b border-dark-200 mb-2">
        <View className="flex-row justify-between items-center">
          <View>
            <Text className="text-white text-2xl font-bold">Orders</Text>
            <Text className="text-gray-500 text-xs mt-1">
              {groupedOrders.length} customer{groupedOrders.length !== 1 ? 's' : ''}
            </Text>
          </View>
          <View className="flex-row items-center gap-2">
             <TouchableOpacity 
              onPress={() => setShowNewCustomerModal(true)}
              className="bg-primary px-3 py-1.5 rounded-full flex-row items-center"
            >
              <Ionicons name="add" size={18} color="white" />
              <Text className="text-white text-xs font-bold ml-1">New Customer</Text>
            </TouchableOpacity>
            {/* Connection indicator */}
            <View className={`flex-row items-center ${isConnected ? 'bg-green-500/10' : 'bg-red-500/10'} px-2 py-1 rounded-full`}>
                <View className={`w-2 h-2 rounded-full mr-1 ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
                <Text className={`text-[10px] font-bold ${isConnected ? 'text-green-500' : 'text-red-500'}`}>
                {isConnected ? 'LIVE' : 'OFFLINE'}
                </Text>
            </View>
          </View>
        </View>
      </View>
      
      <View className="px-4 flex-1"> 
        {error ? (
          <View className="flex-1 justify-center items-center">
            <Ionicons name="alert-circle-outline" size={50} color="#ef4444" />
            <Text className="text-red-500 mt-4 text-center">{error}</Text>
          </View>
        ) : loading && !refreshing ? (
          <View className="flex-1 justify-center items-center">
            <ActivityIndicator size="large" color="#f97316" />
          </View>
        ) : (
          <FlatList
            data={groupedOrders}
            renderItem={renderCustomerCard}
            keyExtractor={(item) => item.customerName}
            refreshControl={
               <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#f97316" />
            }
            ListEmptyComponent={
              <View className="flex-1 items-center justify-center mt-12">
                <Ionicons name="receipt-outline" size={50} color="#333" />
                <Text className="text-gray-500 mt-4">No orders yet</Text>
                <Text className="text-gray-600 text-xs mt-1">Place your first order from the menu!</Text>
              </View>
            }
          />
        )}
      </View>

      <NewCustomerModal 
        visible={showNewCustomerModal}
        onClose={() => setShowNewCustomerModal(false)}
      />
    </SafeAreaView>
  );
}
