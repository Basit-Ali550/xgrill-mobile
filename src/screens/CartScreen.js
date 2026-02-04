
import React, { useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, Image, Alert } from 'react-native';
import { useCart } from '../context/CartContext';
import { ordersAPI } from '../api/client';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

export default function CartScreen() {
  const { cart, removeFromCart, updateQuantity, clearCart, total } = useCart();
  const [loading, setLoading] = useState(false);
  const navigation = useNavigation();

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    
    Alert.alert(
      "Confirm Order",
      `Place order for Rs. ${total.toFixed(2)}?`,
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Order", 
          onPress: async () => {
            setLoading(true);
            try {
              // Map cart to expected format if needed, usually backend expects { productId, quantity } or similar
              // Adjusting based on common patterns. If backend needs specific structure, might need adapting.
              // Assuming backend uses { items: [{ product: id, quantity: num, isDeal: bool }] } or similar
              
              const orderItems = cart.map(item => ({
                product: item._id || item.id,
                quantity: item.quantity,
                // Add deal flag if applicable, or pass item type
                isDeal: item.isDeal || false // Cart context should store this
              }));

              await ordersAPI.placeOrder(orderItems);
              clearCart();
              Alert.alert("Success", "Your order has been placed!", [
                { text: "View Orders", onPress: () => navigation.navigate('Orders') }
              ]);
            } catch (error) {
              console.error(error);
              Alert.alert("Error", "Failed to place order. " + (error.message || ""));
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const renderItem = ({ item }) => (
    <View className="bg-dark-200 rounded-2xl mb-4 p-3 flex-row items-center border border-dark-300">
      <Image 
        source={{ uri: item.image || item.imageUrl || 'https://via.placeholder.com/150' }} 
        className="w-20 h-20 rounded-xl bg-dark-300"
      />
      
      <View className="flex-1 ml-4">
        <Text className="text-white font-bold text-base mb-1" numberOfLines={1}>{item.name}</Text>
        <Text className="text-primary font-bold mb-2">Rs. {(item.price || 0).toFixed(2)}</Text>
        
        <View className="flex-row items-center">
          <TouchableOpacity 
            className="w-8 h-8 rounded-full bg-dark-300 items-center justify-center border border-dark-100"
            onPress={() => updateQuantity(item._id || item.id, Math.max(1, item.quantity - 1))}
          >
            <Ionicons name="remove" size={16} color="white" />
          </TouchableOpacity>
          
          <Text className="text-white mx-3 font-bold w-4 text-center">{item.quantity}</Text>
          
          <TouchableOpacity 
            className="w-8 h-8 rounded-full bg-primary/20 items-center justify-center border border-primary/30"
            onPress={() => updateQuantity(item._id || item.id, item.quantity + 1)}
          >
            <Ionicons name="add" size={16} color="#f97316" />
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity 
        className="p-2"
        onPress={() => removeFromCart(item._id || item.id)}
      >
        <Ionicons name="trash-outline" size={20} color="#ef4444" />
      </TouchableOpacity>
    </View>
  );

  if (cart.length === 0) {
    return (
      <View className="flex-1 bg-dark items-center justify-center p-6">
        <View className="w-24 h-24 bg-dark-200 rounded-full items-center justify-center mb-6">
          <Ionicons name="cart-outline" size={40} color="#666" />
        </View>
        <Text className="text-white text-xl font-bold mb-2">Your Cart is Empty</Text>
        <Text className="text-gray-500 text-center mb-8">
          Looks like you haven't added any items to the cart yet.
        </Text>
        <TouchableOpacity 
          className="bg-primary px-8 py-3 rounded-full"
          onPress={() => navigation.navigate('Home')}
        >
          <Text className="text-white font-bold">Browse Menu</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-dark p-4">
      <FlatList
        data={cart}
        renderItem={renderItem}
        keyExtractor={(item) => (item._id || item.id).toString()}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      />

      <View className="absolute bottom-0 left-0 right-0 bg-dark-100 p-6 border-t border-dark-200 rounded-t-3xl">
        <View className="flex-row justify-between mb-2">
          <Text className="text-gray-400">Subtotal</Text>
          <Text className="text-white font-bold">Rs. {total.toFixed(2)}</Text>
        </View>
        <View className="flex-row justify-between mb-6">
          <Text className="text-gray-400">Total</Text>
          <Text className="text-2xl font-bold text-primary">Rs. {total.toFixed(2)}</Text>
        </View>

        <TouchableOpacity 
          className={`w-full bg-primary py-4 rounded-xl items-center flex-row justify-center ${loading ? 'opacity-70' : ''}`}
          onPress={handleCheckout}
          disabled={loading}
        >
          {loading ? (
             <Text className="text-white font-bold text-lg">Processing...</Text>
          ) : (
            <>
              <Text className="text-white font-bold text-lg mr-2">Checkout</Text>
              <Ionicons name="arrow-forward" size={20} color="white" />
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}
