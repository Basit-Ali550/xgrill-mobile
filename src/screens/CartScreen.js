import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useCart } from '../context/CartContext';
import { useSocket } from '../context/SocketContext';
import { ordersAPI } from '../api/client';

export default function CartScreen({ navigation }) {
  const { items, updateQuantity, removeFromCart, clearCart, totalAmount } =
    useCart();
  const { socket, isConnected } = useSocket();
  const [loading, setLoading] = useState(false);

  // Place order via REST API
  const handlePlaceOrder = async () => {
    if (items.length === 0) {
      Alert.alert('Empty Cart', 'Please add items to your cart first');
      return;
    }

    setLoading(true);

    try {
      // Prepare order items
      const orderItems = items.map((item) => ({
        productId: item.id,
        quantity: item.quantity,
        price: item.price,
      }));

      // Call API
      const response = await ordersAPI.placeOrder(orderItems);

      if (response.data.success) {
        Alert.alert(
          'Order Placed! 🎉',
          response.data.message || 'Your order has been placed successfully!',
          [
            {
              text: 'OK',
              onPress: () => {
                clearCart();
                navigation.navigate('Orders');
              },
            },
          ]
        );
      }
    } catch (error) {
      console.error('Order Error:', error);
      Alert.alert('Error', error.message || 'Failed to place order. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderItem = ({ item }) => (
    <View className="flex-row items-center bg-dark-100 p-4 rounded-xl mb-3 border border-dark-200">
      {/* Item Info */}
      <View className="flex-1">
        <Text className="text-white text-base font-semibold mb-1">
          {item.name}
        </Text>
        <Text className="text-primary text-sm">Rs. {item.price}</Text>
      </View>

      {/* Quantity Controls */}
      <View className="flex-row items-center bg-dark-200 rounded-lg mr-3">
        <TouchableOpacity
          className="w-8 h-8 justify-center items-center"
          onPress={() => updateQuantity(item.id, item.quantity - 1)}
        >
          <Text className="text-white text-lg">−</Text>
        </TouchableOpacity>
        <Text className="text-white font-semibold px-2">{item.quantity}</Text>
        <TouchableOpacity
          className="w-8 h-8 justify-center items-center"
          onPress={() => updateQuantity(item.id, item.quantity + 1)}
        >
          <Text className="text-white text-lg">+</Text>
        </TouchableOpacity>
      </View>

      {/* Remove Button */}
      <TouchableOpacity
        className="p-2"
        onPress={() => removeFromCart(item.id)}
      >
        <Text className="text-xl">🗑️</Text>
      </TouchableOpacity>
    </View>
  );

  if (items.length === 0) {
    return (
      <View className="flex-1 justify-center items-center bg-dark px-6">
        <Text className="text-5xl mb-4">🛒</Text>
        <Text className="text-white text-xl font-bold mb-2">
          Your cart is empty
        </Text>
        <Text className="text-gray-400 text-center mb-6">
          Add some delicious items from our menu!
        </Text>
        <TouchableOpacity
          className="bg-primary px-6 py-3 rounded-xl"
          onPress={() => navigation.navigate('Home')}
        >
          <Text className="text-white font-semibold">Browse Menu</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-dark">
      {/* Connection Status */}
      {!isConnected && (
        <View className="bg-red-500/20 px-4 py-2">
          <Text className="text-red-400 text-center text-xs">
            ⚠️ Offline - Real-time features unavailable
          </Text>
        </View>
      )}

      {/* Cart Items */}
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 16 }}
        showsVerticalScrollIndicator={false}
      />

      {/* Order Summary */}
      <View className="bg-dark-100 p-5 border-t border-dark-200">
        <View className="flex-row justify-between mb-2">
          <Text className="text-gray-400">Subtotal</Text>
          <Text className="text-white">Rs. {totalAmount}</Text>
        </View>
        <View className="flex-row justify-between mb-2">
          <Text className="text-gray-400">Delivery</Text>
          <Text className="text-green-500">FREE</Text>
        </View>
        <View className="h-px bg-dark-200 my-3" />
        <View className="flex-row justify-between mb-4">
          <Text className="text-white text-lg font-bold">Total</Text>
          <Text className="text-primary text-xl font-bold">
            Rs. {totalAmount}
          </Text>
        </View>

        <TouchableOpacity
          className={`bg-primary p-4 rounded-xl items-center ${
            loading ? 'opacity-70' : ''
          }`}
          onPress={handlePlaceOrder}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text className="text-white text-lg font-semibold">
              Place Order
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}
