
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, FlatList, RefreshControl, ActivityIndicator, Alert, TouchableOpacity, TextInput, ScrollView } from 'react-native';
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
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('Active'); // 'All', 'Active', 'Inactive'
  const [filterDropdownVisible, setFilterDropdownVisible] = useState(false);
  const [orderStatusFilter, setOrderStatusFilter] = useState('All'); // 'All', 'Pending', 'Preparing', 'Prepared', 'Delivered'
  const { customers, switchCustomer, hasActiveCustomer, addCustomer, toggleCustomerStatus } = useCustomer();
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

    // On any status update, refetch all orders to get complete fresh data
    const handleStatusUpdate = (data) => {
      console.log('📡 Received order status update:', data.orderNumber, '→', data.status);
      // Immediately patch local state for instant UI feedback
      setOrders(prev => 
        prev.map(order => 
          order.id === data.orderId 
            ? { ...order, status: data.status, ...(data.totalAmount !== undefined ? { totalAmount: data.totalAmount } : {}) }
            : order
        )
      );
    };

    const handleNewOrder = (order) => {
      console.log('📡 Received new order:', order.orderNumber || order.id);
      setOrders(prev => {
        if (prev.find(o => o.id === order.id)) return prev;
        return [order, ...prev];
      });
    };

    // Re-fetch orders when socket reconnects (may have missed events while disconnected)
    const handleReconnect = () => {
      console.log('🔄 Socket reconnected, refreshing orders...');
      fetchOrders();
    };

    socket.on('order_status_update', handleStatusUpdate);
    socket.on('my_order_updated', handleStatusUpdate);
    socket.on('new_order', handleNewOrder);
    socket.on('connect', handleReconnect);

    return () => {
      socket.off('order_status_update', handleStatusUpdate);
      socket.off('my_order_updated', handleStatusUpdate);
      socket.off('new_order', handleNewOrder);
      socket.off('connect', handleReconnect);
    };
  }, [socket]);

  // ─── Auto-End Session Logic ──────────────────────────────
  useEffect(() => {
    if (!customers || !Array.isArray(customers) || customers.length === 0) return;

    customers.forEach(customer => {
      if (!customer || !customer.isActive) return;

      const customerOrders = orders.filter(
        o => o.customerName === customer.name || (o.customerPhone && o.customerPhone === customer.phone)
      );

      if (customerOrders.length > 0) {
        const allCompleted = customerOrders.every(order => 
          ['COMPLETED', 'DELIVERED', 'CANCELLED'].includes(order.status?.toUpperCase())
        );

        if (allCompleted) {
           console.log(`Auto-ending session for ${customer.name} (All orders completed)`);
           toggleCustomerStatus(customer.id);
        }
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders, customers]);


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
    let targetCustomerId;
    
    if (localCustomer) {
      // If customer exists but is inactive, reactivate them
      if (!localCustomer.isActive) {
        toggleCustomerStatus(localCustomer.id);
      }
      switchCustomer(localCustomer.id);
      targetCustomerId = localCustomer.id;
    } else {
      // If customer not in local list (e.g. app restart), add them back/revive session
      const newCustomer = addCustomer(customerName, customerPhone || '');
      targetCustomerId = newCustomer.id;
    }
    navigation.navigate('Menu', { customerId: targetCustomerId });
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

  // ─── Group orders by customerName AND merge active local customers ───
  const groupedOrders = useMemo(() => {
    const groups = {};
    const today = new Date().toISOString().split('T')[0];

    // 1. Process API orders
    orders.forEach(order => {
      // Filter out orders that are not from today
      const orderDate = new Date(order.createdAt).toISOString().split('T')[0];
      if (orderDate !== today) return;

      const key = order.customerName || 'Unknown Customer';
      if (!groups[key]) {
        groups[key] = {
          customerName: key,
          customerPhone: order.customerPhone || order.phone || '',
          orders: [],
          grandTotal: 0,
          isLocal: false,
          cartTotal: 0,
          cartItemCount: 0,
          lastActivity: new Date(order.createdAt).getTime(),
          isActive: true, // Default for non-local orders unless matched
          localId: null,
        };
      }
      groups[key].orders.push(order);
      groups[key].grandTotal += order.totalAmount || 0;
      
      const orderTime = new Date(order.createdAt).getTime();
      if (orderTime > groups[key].lastActivity) {
        groups[key].lastActivity = orderTime;
      }
    });

    // 2. Merge local customers
    customers.forEach(localC => {
      const key = localC.name;
      const createdDate = localC.createdAt ? new Date(localC.createdAt).toISOString().split('T')[0] : null;
      const hasCartItems = localC.cart && localC.cart.length > 0;
      const hasOrdersToday = !!groups[key];

      if (!hasOrdersToday && createdDate !== today && !hasCartItems) {
        return;
      }

      if (!groups[key]) {
        groups[key] = {
          customerName: key,
          customerPhone: localC.phone,
          orders: [],
          grandTotal: 0,
          isLocal: true,
          cartTotal: 0,
          cartItemCount: 0,
          lastActivity: new Date(localC.createdAt).getTime(),
          isActive: localC.isActive !== false,
          localId: localC.id,
        };
      } else {
        groups[key].isLocal = true;
        groups[key].isActive = localC.isActive !== false;
        groups[key].localId = localC.id;
      }
      
      // Calculate active cart info
      const currentCartTotal = localC.cart.reduce((sum, item) => sum + ((item.price || 0) * (item.quantity || 1)), 0);
      const currentItemCount = localC.cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
      groups[key].cartTotal = currentCartTotal;
      groups[key].cartItemCount = currentItemCount;
      
      if (currentItemCount > 0) {
        groups[key].lastActivity = Date.now(); 
      }
    });

    // 3. Compute aggregate order status for each group
    // Flow: PENDING → PREPARING → PREPARED → OUT_FOR_DELIVERY → DELIVERED → COMPLETED
    Object.values(groups).forEach(g => {
      if (g.orders.length === 0) {
        g.aggregateStatus = g.cartItemCount > 0 ? 'In Cart' : 'No Orders';
        return;
      }
      const statuses = g.orders.map(o => o.status?.toUpperCase());
      // Exact match — all orders at the same status
      if (statuses.every(s => s === 'COMPLETED')) g.aggregateStatus = 'All Completed';
      else if (statuses.every(s => s === 'DELIVERED')) g.aggregateStatus = 'All Delivered';
      else if (statuses.every(s => s === 'PREPARED')) g.aggregateStatus = 'All Prepared';
      else if (statuses.every(s => s === 'CANCELLED')) g.aggregateStatus = 'All Cancelled';
      // Partial / in-progress statuses
      else if (statuses.some(s => s === 'OUT_FOR_DELIVERY')) g.aggregateStatus = 'On the Way';
      else if (statuses.some(s => s === 'PREPARING')) g.aggregateStatus = 'Preparing';
      else if (statuses.some(s => s === 'PENDING')) g.aggregateStatus = 'Pending';
      else if (statuses.some(s => s === 'PREPARED')) g.aggregateStatus = 'Prepared';
      else if (statuses.some(s => s === 'DELIVERED')) g.aggregateStatus = 'Delivered';
      else g.aggregateStatus = 'Mixed';
    });

    let result = Object.values(groups);

    // Filter by Customer Status (Active/Inactive)
    if (filterStatus !== 'All') {
      const showActive = filterStatus === 'Active';
      result = result.filter(g => g.isActive === showActive);
    }

    // Filter by Order Status
    if (orderStatusFilter !== 'All') {
      const filterMap = {
        'Pending': (g) => g.orders.some(o => o.status?.toUpperCase() === 'PENDING'),
        'Preparing': (g) => g.orders.some(o => o.status?.toUpperCase() === 'PREPARING'),
        'Prepared': (g) => g.orders.every(o => o.status?.toUpperCase() === 'PREPARED'),
        'Delivered': (g) => g.orders.every(o => o.status?.toUpperCase() === 'DELIVERED'),
        'Completed': (g) => g.orders.every(o => o.status?.toUpperCase() === 'COMPLETED'),
      };
      const filterFn = filterMap[orderStatusFilter];
      if (filterFn) result = result.filter(g => g.orders.length > 0 && filterFn(g));
    }

    // Filter by Search Query
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(g => 
        g.customerName.toLowerCase().includes(q) || 
        (g.customerPhone && g.customerPhone.includes(q))
      );
    }

    // Sort groups: most recent activity first
    return result.sort((a, b) => b.lastActivity - a.lastActivity);
  }, [orders, customers, filterStatus, searchQuery, orderStatusFilter]);

  const renderOrderItems = (order) => {
    return (order.items || []).map((orderItem, index) => {
      const product = orderItem.product || orderItem.deal;
      const name = product?.name || "Unknown Item";
      const qty = orderItem.quantity || 1;
      const price = orderItem.price || product?.basePrice || product?.dealPrice || 0;

      return (
        <View key={`${order.id}-${index}`} className="flex-row justify-between items-center mb-1.5">
          <View className="flex-1 mr-2">
            <Text className="text-gray-300 text-sm">{qty}= {name}</Text>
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
    const hasOrders = group.orders.length > 0;
    const hasCart = group.cartItemCount > 0;

    return (
      <View className={`rounded-xl mb-4 border overflow-hidden ${group.isActive ? 'bg-dark-200 border-dark-300' : 'bg-dark-200 border-red-900/30 opacity-70'}`}>
        {/* Customer Header */}
        <TouchableOpacity 
          className="p-4 flex-row justify-between items-center"
          onPress={() => {
             setExpandedCustomer(isExpanded ? null : group.customerName);
             setFilterDropdownVisible(false); 
          }}
          activeOpacity={0.7}
        >
          <View className="flex-1">
            <View className="flex-row items-center mb-1">
              {/* Icon Color Logic: Local=Green, Remote=Orange. If Inactive, greyed out? User said 'Online badge removed', implying Green vs Orange. */}
              <Ionicons 
                name="person-circle" 
                size={22} 
                color={!group.isActive ? "#666" : group.isLocal ? "#22c55e" : "#f97316"} 
              />
              <Text className={`text-white font-bold text-lg ml-2 ${!group.isActive && 'text-gray-500 line-through'}`}>{group.customerName}</Text>
              
              {!group.isActive && (
                <View className="bg-red-500/20 px-2 py-0.5 rounded ml-2">
                  <Text className="text-red-500 text-[10px] font-bold">INACTIVE</Text>
                </View>
              )}
              
              {/* ORIGINAL BEHAVIOR: Show ACTIVE for local customers if they are active */}
              {group.isLocal && group.isActive && (
                <View className="bg-green-500/20 px-2 py-0.5 rounded ml-2">
                  <Text className="text-green-500 text-[10px] font-bold">ACTIVE</Text>
                </View>
              )}
            </View>
            {group.customerPhone ? (
              <Text className="text-gray-500 text-xs ml-7">📞 {group.customerPhone}</Text>
            ) : null}
            
            <View className="ml-7 mt-1 flex-row flex-wrap gap-2">
                <Text className="text-gray-500 text-xs">
                {group.orders.length} order{group.orders.length !== 1 ? 's' : ''}
                </Text>
                {hasCart && (
                    <Text className="text-primary text-xs font-bold">
                    • Cart: {group.cartItemCount} items (Rs. {group.cartTotal})
                    </Text>
                )}
                {/* Aggregate Order Status Badge */}
                {group.orders.length > 0 && (() => {
                  const statusStyles = {
                    'All Prepared': { bg: 'bg-purple-500/15', text: 'text-purple-400', icon: 'checkmark-done' },
                    'All Delivered': { bg: 'bg-green-500/15', text: 'text-green-400', icon: 'checkmark-circle' },
                    'All Completed': { bg: 'bg-teal-500/15', text: 'text-teal-400', icon: 'checkmark-done-circle' },
                    'All Cancelled': { bg: 'bg-red-500/15', text: 'text-red-400', icon: 'close-circle' },
                    'Preparing': { bg: 'bg-blue-500/15', text: 'text-blue-400', icon: 'flame' },
                    'Pending': { bg: 'bg-orange-500/15', text: 'text-orange-400', icon: 'time' },
                    'Prepared': { bg: 'bg-purple-500/15', text: 'text-purple-400', icon: 'checkmark-done' },
                    'On the Way': { bg: 'bg-cyan-500/15', text: 'text-cyan-400', icon: 'bicycle' },
                  };
                  const style = statusStyles[group.aggregateStatus] || { bg: 'bg-gray-500/15', text: 'text-gray-400', icon: 'help-circle' };
                  return (
                    <View className={`flex-row items-center ${style.bg} px-1.5 py-0.5 rounded`}>
                      <Ionicons name={style.icon} size={10} color={style.text === 'text-purple-400' ? '#a855f7' : style.text === 'text-green-400' ? '#22c55e' : style.text === 'text-teal-400' ? '#14b8a6' : style.text === 'text-red-400' ? '#ef4444' : style.text === 'text-blue-400' ? '#3b82f6' : style.text === 'text-orange-400' ? '#f97316' : style.text === 'text-cyan-400' ? '#06b6d4' : '#9ca3af'} />
                      <Text className={`${style.text} text-[10px] font-bold ml-1`}>{group.aggregateStatus}</Text>
                    </View>
                  );
                })()}
            </View>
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
              <Text className="text-white font-extrabold text-lg">
                Rs. {(group.grandTotal + group.cartTotal).toFixed(0)}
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
            {/* Active Cart Banner */}
            {hasCart && group.isActive && (
                <TouchableOpacity
                    onPress={() => handleAddItems(group.customerName, group.customerPhone)}
                    className="bg-primary/10 p-3 flex-row justify-between items-center border-b border-dark-400"
                >
                    <View className="flex-row items-center">
                        <Ionicons name="cart" size={16} color="#f97316" />
                        <Text className="text-primary font-bold text-sm ml-2">Items in Cart</Text>
                    </View>
                    <View className="flex-row items-center">
                        <Text className="text-white text-xs mr-2">{group.cartItemCount} items</Text>
                        <Ionicons name="arrow-forward" size={14} color="#f97316" />
                    </View>
                </TouchableOpacity>
            )}

            {group.orders.length === 0 && !hasCart && group.isActive && (
                <View className="p-4 items-center">
                    <Text className="text-gray-500 text-sm">No orders placed yet.</Text>
                    <TouchableOpacity 
                        className="mt-2 bg-primary px-4 py-2 rounded-lg"
                        onPress={() => handleAddItems(group.customerName, group.customerPhone)}
                    >
                        <Text className="text-white font-bold text-sm">Start Ordering</Text>
                    </TouchableOpacity>
                </View>
            )}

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
                  {/* <View className="flex-row justify-between pt-2 border-t border-dark-400">
                    <Text className="text-gray-500 text-xs">Order Total</Text>
                    <Text className="text-primary font-bold text-sm">
                      Rs. {(order.totalAmount || 0).toFixed(0)}
                    </Text>
                  </View> */}
                </View>
              );
            })}

            {/* Actions Footer */}
             {group.isLocal && (
                <View className="border-t border-dark-300 flex-row">
                   {/* Toggle Status (Mark Inactive/Active) */}
                   <TouchableOpacity 
                      className={`flex-1 p-3 flex-row justify-center items-center ${group.isActive ? 'bg-red-500/10' : 'bg-green-500/10'} border-r border-dark-300`}
                      onPress={() => {
                        if (group.localId) toggleCustomerStatus(group.localId);
                      }}
                   >
                     <Ionicons name={group.isActive ? "power" : "refresh"} size={18} color={group.isActive ? "#ef4444" : "#22c55e"} />
                     <Text className={`font-bold text-sm ml-2 ${group.isActive ? 'text-red-500' : 'text-green-500'}`}>
                        {group.isActive ? 'End Session' : 'Reactivate'}
                     </Text>
                   </TouchableOpacity>

                   {/* Add Items (Always Visible - Reactivates if needed) */}
                   <TouchableOpacity 
                     className="flex-1 p-3 flex-row justify-center items-center bg-primary/5"
                     onPress={() => handleAddItems(group.customerName, group.customerPhone)}
                   >
                     <Ionicons name="add-circle" size={18} color="#f97316" />
                     <Text className="text-primary font-bold text-sm ml-2">Add Items</Text>
                   </TouchableOpacity>
                </View>
             )}
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-dark" edges={['top']}>
      <View className="px-4 py-3 bg-dark border-b border-dark-200 mb-2">
        {/* Header with Connection Status */}
        <View className="flex-row justify-between items-center mb-4">
          <View>
            <Text className="text-white text-2xl font-bold">Dashboard</Text>
            <Text className="text-gray-500 text-xs mt-1">
              {groupedOrders.length} {filterStatus === 'All' ? 'total' : filterStatus.toLowerCase()} customer{groupedOrders.length !== 1 ? 's' : ''}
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

            <View className={`flex-row items-center ${isConnected ? 'bg-green-500/10' : 'bg-red-500/10'} px-2 py-1 rounded-full`}>
                <View className={`w-2 h-2 rounded-full mr-1 ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
                <Text className={`text-[10px] font-bold ${isConnected ? 'text-green-500' : 'text-red-500'}`}>
                {isConnected ? 'LIVE' : 'OFFLINE'}
                </Text>
            </View>
          </View>
        </View>

        {/* Search & Filter Row */}
        <View className="flex-row gap-2 mb-3 bg-dark-200 p-1 rounded-xl border border-dark-300 z-50">
           {/* Search Input */}
           <View className="flex-1 flex-row items-center px-2">
              <Ionicons name="search" size={18} color="#666" />
              <TextInput
                  className="flex-1 ml-2 text-white h-full py-2"
                  placeholder="Search customers..."
                  placeholderTextColor="#666"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  style={{ color: 'white' }} 
               />
               {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <Ionicons name="close-circle" size={16} color="#666" />
                  </TouchableOpacity>
               )}
           </View>

           {/* Filter Dropdown Trigger */}
           <View className="relative">
              <TouchableOpacity 
                onPress={() => setFilterDropdownVisible(!filterDropdownVisible)}
                className="flex-row items-center bg-dark-300 px-3 py-2 rounded-lg border border-dark-400"
              >
                <Text className={`text-xs font-bold mr-1 ${filterStatus === 'Active' ? 'text-green-500' : filterStatus === 'Inactive' ? 'text-red-500' : 'text-white'}`}>
                  {filterStatus}
                </Text>
                <Ionicons name="chevron-down" size={14} color="#999" />
              </TouchableOpacity>

              {/* Dropdown Menu (Simulated) */}
              {filterDropdownVisible && (
                <View className="absolute top-10 right-0 w-32 bg-dark-300 rounded-xl border border-dark-400 shadow-xl z-50 overflow-hidden">
                  {['Active', 'All', 'Inactive'].map((status) => (
                    <TouchableOpacity
                      key={status}
                      onPress={() => {
                        setFilterStatus(status);
                        setFilterDropdownVisible(false);
                      }}
                      className={`p-3 border-b border-dark-400 flex-row items-center justify-between ${filterStatus === status ? 'bg-dark-400' : ''}`}
                    >
                      <Text className={`text-xs font-bold ${
                        status === 'Active' ? 'text-green-500' : status === 'Inactive' ? 'text-red-500' : 'text-gray-300'
                      }`}>
                        {status}
                      </Text>
                      {filterStatus === status && <Ionicons name="checkmark" size={14} color="white" />}
                    </TouchableOpacity>
                  ))}
                </View>
              )}
           </View>
        </View>

        {/* Order Status Filter Tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-2" contentContainerStyle={{ gap: 6 }}>
          {['All', 'Pending', 'Preparing', 'Prepared', 'Delivered', 'Completed'].map((tab) => {
            const isActive = orderStatusFilter === tab;
            const tabColors = {
              'All': { active: 'bg-white', text: 'text-black', inactive: 'bg-dark-200', inactiveText: 'text-gray-400' },
              'Pending': { active: 'bg-orange-500', text: 'text-white', inactive: 'bg-dark-200', inactiveText: 'text-orange-400' },
              'Preparing': { active: 'bg-blue-500', text: 'text-white', inactive: 'bg-dark-200', inactiveText: 'text-blue-400' },
              'Prepared': { active: 'bg-purple-500', text: 'text-white', inactive: 'bg-dark-200', inactiveText: 'text-purple-400' },
              'Delivered': { active: 'bg-green-600', text: 'text-white', inactive: 'bg-dark-200', inactiveText: 'text-green-400' },
              'Completed': { active: 'bg-teal-500', text: 'text-white', inactive: 'bg-dark-200', inactiveText: 'text-teal-400' },
            };
            const colors = tabColors[tab];
            return (
              <TouchableOpacity
                key={tab}
                onPress={() => setOrderStatusFilter(tab)}
                className={`px-3 py-1.5 rounded-full border ${isActive ? colors.active + ' border-transparent' : colors.inactive + ' border-dark-300'}`}
              >
                <Text className={`text-xs font-bold ${isActive ? colors.text : colors.inactiveText}`}>{tab}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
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
