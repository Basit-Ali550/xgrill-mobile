
import React from 'react';
import { View, Text, TouchableOpacity, Modal, Image, ScrollView, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

// Custom Checkout Confirmation Modal
export default function CheckoutModal({ 
  visible, 
  onClose, 
  onConfirm, 
  cartItems = [], 
  total = 0,
  loading = false 
}) {
  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/70 justify-end">
        <View className="bg-dark rounded-t-3xl max-h-[85%]">
          {/* Header */}
          <View className="flex-row justify-between items-center px-5 pt-5 pb-3 border-b border-dark-300">
            <View>
              <Text className="text-white text-xl font-bold">Confirm Order</Text>
              <Text className="text-gray-500 text-sm">{cartItems.length} items in your cart</Text>
            </View>
            <TouchableOpacity 
              onPress={onClose}
              className="w-8 h-8 bg-dark-200 rounded-full items-center justify-center"
            >
              <Ionicons name="close" size={20} color="#9ca3af" />
            </TouchableOpacity>
          </View>

          {/* Order Items */}
          <ScrollView 
            className="max-h-72 px-5 py-4"
            showsVerticalScrollIndicator={false}
          >
            {cartItems.map((item, index) => (
              <View 
                key={item._id || item.id || index} 
                className="flex-row items-center mb-3 bg-dark-200 rounded-xl p-3 border border-dark-300"
              >
                <Image 
                  source={{ uri: item.image || 'https://via.placeholder.com/60' }}
                  className="w-14 h-14 rounded-lg bg-dark-300"
                  resizeMode="cover"
                />
                <View className="flex-1 ml-3">
                  <Text className="text-white font-bold text-sm" numberOfLines={1}>{item.name}</Text>
                  <View className="flex-row items-center justify-between mt-1">
                    <Text className="text-gray-500 text-xs">Qty: {item.quantity}</Text>
                    <Text className="text-primary font-bold">Rs. {((item.price || 0) * item.quantity).toFixed(0)}</Text>
                  </View>
                </View>
              </View>
            ))}
          </ScrollView>

          {/* Order Summary */}
          <View className="px-5 py-4 border-t border-dark-300">
            <View className="flex-row justify-between items-center mb-2">
              <Text className="text-gray-500">Subtotal</Text>
              <Text className="text-white font-medium">Rs. {total.toFixed(0)}</Text>
            </View>
            <View className="flex-row justify-between items-center mb-2">
              <Text className="text-gray-500">Delivery Fee</Text>
              <Text className="text-green-400 font-medium">FREE</Text>
            </View>
            <View className="flex-row justify-between items-center pt-3 border-t border-dark-300">
              <Text className="text-white text-lg font-bold">Total</Text>
              <Text className="text-primary text-2xl font-extrabold">Rs. {total.toFixed(0)}</Text>
            </View>
          </View>

          {/* Action Buttons */}
          <View className="px-5 pb-8 pt-2">
            <TouchableOpacity 
              className={`w-full py-4 rounded-2xl flex-row justify-center items-center overflow-hidden ${loading ? 'opacity-70' : ''}`}
              onPress={onConfirm}
              disabled={loading}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={['#f97316', '#ea580c']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                className="absolute inset-0"
              />
              {loading ? (
                <Text className="text-white font-bold text-lg">Processing Order...</Text>
              ) : (
                <>
                  <Ionicons name="checkmark-circle" size={22} color="white" />
                  <Text className="text-white font-bold text-lg ml-2">Place Order</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity 
              className="w-full py-4 mt-3 rounded-2xl items-center border border-dark-300"
              onPress={onClose}
              disabled={loading}
            >
              <Text className="text-gray-400 font-bold">Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}
