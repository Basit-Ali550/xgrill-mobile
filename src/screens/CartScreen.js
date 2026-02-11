
import React, { useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, Image, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useCart } from '../context/CartContext';
import { useSession } from '../context/SessionContext';
import { ordersAPI } from '../api/client';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import CheckoutModal from '../components/CheckoutModal';
import OrderSuccessModal from '../components/OrderSuccessModal';
import CustomerInfoModal from '../components/CustomerInfoModal';

export default function CartScreen() {
  const { cart, removeFromCart, updateQuantity, clearCart, total } = useCart();
  const { activeSession, hasActiveSession, startSession } = useSession();
  const [loading, setLoading] = useState(false);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [sessionStartLoading, setSessionStartLoading] = useState(false);
  const navigation = useNavigation();

  const handleCheckout = () => {
    if (cart.length === 0) return;
    
    // If no active session, prompt for customer info first
    if (!hasActiveSession) {
      setShowCustomerModal(true);
      return;
    }
    
    // Active session exists, proceed to checkout confirmation
    setShowCheckoutModal(true);
  };

  const handleCustomerSubmit = async (name, phone) => {
    setSessionStartLoading(true);
    try {
      await startSession(name, phone);
      setShowCustomerModal(false);
      // Now show checkout modal
      setShowCheckoutModal(true);
    } catch (error) {
      Alert.alert('Error', 'Failed to start session. ' + (error.message || ''));
    } finally {
      setSessionStartLoading(false);
    }
  };

  const confirmOrder = async () => {
    console.log('=== CONFIRM ORDER STARTED ===');
    setLoading(true);
    try {
      // Backend expects productId or dealId, not product
      const orderItems = cart.map(item => {
        if (item.isDeal) {
          return {
            dealId: item._id || item.id,
            quantity: item.quantity,
          };
        }
        return {
          productId: item._id || item.id,
          quantity: item.quantity,
        };
      });

      // Build payload with session info
      const payload = {
        items: orderItems,
        customerName: activeSession?.customerName || null,
        customerPhone: activeSession?.customerPhone || null,
        sessionId: activeSession?.id || null,
      };

      console.log('Placing order with payload:', payload);
      const response = await ordersAPI.placeOrder(payload);
      console.log('Order placed successfully:', response.data);
      
      clearCart();
      setShowCheckoutModal(false);
      
      console.log('=== SHOWING SUCCESS MODAL ===');
      // Show fireworks celebration
      setShowSuccessModal(true);
    } catch (error) {
      console.error('Order failed:', error);
      Alert.alert("Error", "Failed to place order. " + (error.message || ""));
    } finally {
      setLoading(false);
    }
  };

  const renderItem = ({ item, index }) => {
    const itemTotal = (item.price || 0) * item.quantity;
    const isLast = index === cart.length - 1;
    
    return (
      <View className={`bg-dark-200 rounded-2xl mb-4 overflow-hidden border border-dark-300 ${!isLast ? '' : ''}`}>
        {/* Item Header with Image */}
        <View className="flex-row">
          <View className="relative">
            <Image 
              source={{ uri: item.image || item.imageUrl || 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=200' }} 
              className="w-28 h-28 bg-dark-300"
              resizeMode="cover"
            />
            {item.isDeal && (
              <View className="absolute top-2 left-2 bg-primary px-2 py-0.5 rounded-full flex-row items-center">
                <Ionicons name="flame" size={10} color="white" />
                <Text className="text-white text-[8px] font-bold ml-0.5">DEAL</Text>
              </View>
            )}
          </View>
          
          <View className="flex-1 p-3 justify-between">
            {/* Name & Delete */}
            <View className="flex-row justify-between items-start">
              <Text className="text-white font-bold text-base flex-1 mr-2" numberOfLines={2}>{item.name}</Text>
              <TouchableOpacity 
                className="w-8 h-8 bg-red-500/10 rounded-full items-center justify-center"
                onPress={() => removeFromCart(item._id || item.id)}
              >
                <Ionicons name="trash-outline" size={16} color="#ef4444" />
              </TouchableOpacity>
            </View>
            
            {/* Price per unit */}
            <Text className="text-gray-500 text-xs mt-1">Rs. {(item.price || 0).toFixed(0)} each</Text>
            
            {/* Quantity & Total */}
            <View className="flex-row items-center justify-between mt-2">
              <View className="flex-row items-center bg-dark-300 rounded-full">
                <TouchableOpacity 
                  className="w-9 h-9 rounded-full items-center justify-center"
                  onPress={() => updateQuantity(item._id || item.id, Math.max(1, item.quantity - 1))}
                >
                  <Ionicons name="remove" size={18} color="#9ca3af" />
                </TouchableOpacity>
                
                <Text className="text-white font-bold text-base mx-3 min-w-[20px] text-center">
                  {item.quantity}
                </Text>
                
                <TouchableOpacity 
                  className="w-9 h-9 rounded-full bg-primary items-center justify-center"
                  onPress={() => updateQuantity(item._id || item.id, item.quantity + 1)}
                >
                  <Ionicons name="add" size={18} color="white" />
                </TouchableOpacity>
              </View>
              
              <Text className="text-primary font-extrabold text-lg">
                Rs. {itemTotal.toFixed(0)}
              </Text>
            </View>
          </View>
        </View>
      </View>
    );
  };

  // Empty Cart State - but still show success modal if order was just placed
  if (cart.length === 0 && !showSuccessModal) {
    return (
      <SafeAreaView className="flex-1 bg-dark" edges={['top']}>
        <View className="flex-1 items-center justify-center p-6">
          <View className="w-32 h-32 bg-dark-200 rounded-full items-center justify-center mb-6 border border-dark-300">
            <Ionicons name="cart-outline" size={60} color="#444" />
          </View>
          <Text className="text-white text-2xl font-bold mb-2">Your Cart is Empty</Text>
          <Text className="text-gray-500 text-center mb-8 px-8">
            Looks like you haven't added any delicious items to your cart yet.
          </Text>
          <TouchableOpacity 
            className="flex-row items-center bg-primary px-8 py-4 rounded-2xl"
            onPress={() => navigation.navigate('Home')}
          >
            <Ionicons name="restaurant" size={20} color="white" />
            <Text className="text-white font-bold text-lg ml-2">Browse Menu</Text>
          </TouchableOpacity>
        </View>
        
        {/* Order Success Modal - needed here too */}
        <OrderSuccessModal 
          visible={showSuccessModal}
          onClose={() => {
            setShowSuccessModal(false);
          }}
          onViewOrders={() => {
            setShowSuccessModal(false);
            navigation.navigate('Orders');
          }}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-dark" edges={['top']}>
      {/* Header */}
      <View className="px-5 py-4 flex-row justify-between items-center">
        <View>
          <Text className="text-white text-2xl font-bold">My Cart</Text>
          <Text className="text-gray-500 text-sm">{cart.length} item{cart.length > 1 ? 's' : ''}</Text>
        </View>
        <TouchableOpacity 
          className="flex-row items-center bg-red-500/10 px-4 py-2 rounded-full"
          onPress={() => {
            Alert.alert(
              "Clear Cart",
              "Remove all items from your cart?",
              [
                { text: "Cancel", style: "cancel" },
                { text: "Clear", style: "destructive", onPress: clearCart }
              ]
            );
          }}
        >
          <Ionicons name="trash-outline" size={16} color="#ef4444" />
          <Text className="text-red-400 font-medium ml-1 text-sm">Clear</Text>
        </TouchableOpacity>
      </View>

      {/* Active Session Banner */}
      {hasActiveSession && (
        <View className="mx-4 mb-3 bg-orange-500/10 rounded-xl px-4 py-3 flex-row items-center border border-orange-500/20">
          <Ionicons name="person-circle" size={24} color="#f97316" />
          <View className="ml-3 flex-1">
            <Text className="text-orange-400 font-bold text-sm">{activeSession.customerName}</Text>
            <Text className="text-orange-400/60 text-xs">{activeSession.customerPhone}</Text>
          </View>
          <View className="bg-green-500/20 px-2 py-1 rounded-full">
            <Text className="text-green-400 text-[10px] font-bold">ACTIVE</Text>
          </View>
        </View>
      )}

      {/* Cart Items */}
      <FlatList
        data={cart}
        renderItem={renderItem}
        keyExtractor={(item) => (item._id || item.id).toString()}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 200 }}
        showsVerticalScrollIndicator={false}
      />

      {/* Bottom Checkout Bar */}
      <View className="absolute bottom-0 left-0 right-0 bg-dark border-t border-dark-300">
        <SafeAreaView edges={['bottom']} className="px-5 pt-4 pb-2">
          {/* Summary */}
          <View className="flex-row justify-between items-center mb-2">
            <Text className="text-gray-500">Subtotal ({cart.length} items)</Text>
            <Text className="text-white font-medium">Rs. {total.toFixed(0)}</Text>
          </View>
          <View className="flex-row justify-between items-center mb-4">
            <Text className="text-gray-500">Delivery Fee</Text>
            <Text className="text-green-400 font-medium">FREE</Text>
          </View>
          
          {/* Total & Checkout Button */}
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-gray-500 text-xs">Total</Text>
              <Text className="text-primary text-2xl font-extrabold">Rs. {total.toFixed(0)}</Text>
            </View>
            
            <TouchableOpacity 
              className="flex-1 ml-5 py-4 rounded-2xl flex-row justify-center items-center overflow-hidden"
              onPress={handleCheckout}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={['#f97316', '#ea580c']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                className="absolute inset-0"
              />
              <Ionicons name="bag-check" size={22} color="white" />
              <Text className="text-white font-bold text-lg ml-2">Checkout</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>

      {/* Customer Info Modal - appears if no active session */}
      <CustomerInfoModal 
        visible={showCustomerModal}
        onClose={() => setShowCustomerModal(false)}
        onSubmit={handleCustomerSubmit}
        loading={sessionStartLoading}
      />

      {/* Checkout Confirmation Modal */}
      <CheckoutModal 
        visible={showCheckoutModal}
        onClose={() => setShowCheckoutModal(false)}
        onConfirm={confirmOrder}
        cartItems={cart}
        total={total}
        loading={loading}
      />

      {/* Order Success Celebration Modal */}
      <OrderSuccessModal 
        visible={showSuccessModal}
        onClose={() => {
          setShowSuccessModal(false);
        }}
        onViewOrders={() => {
          setShowSuccessModal(false);
          navigation.navigate('Orders');
        }}
      />
    </SafeAreaView>
  );
}
