
import React, { useState, useRef, useEffect } from 'react';
import { View, Text, Image, ScrollView, TouchableOpacity, Animated, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCustomer } from '../context/CustomerContext';
import { useNavigation } from '@react-navigation/native';

const { width, height } = Dimensions.get('window');

// Generate simulated rating
const getSimulatedRating = (id) => {
  const hash = (id || 'default').split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return (4.0 + (hash % 10) / 10).toFixed(1);
};

export default function DealDetailScreen({ route }) {
  const { item } = route.params;
  const { addToCart } = useCustomer();
  const navigation = useNavigation();
  const [adding, setAdding] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  
  const rating = getSimulatedRating(item.id || item._id);

  useEffect(() => {
    // Load liked status
    const loadLikedStatus = async () => {
      try {
        const stored = await AsyncStorage.getItem('likedItems');
        if (stored) {
          const likedItems = JSON.parse(stored);
          setIsLiked(!!likedItems[item.id || item._id]);
        }
      } catch (err) {
        console.error('Error loading liked status:', err);
      }
    };
    loadLikedStatus();

    // Start animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const toggleLike = async () => {
    try {
      const stored = await AsyncStorage.getItem('likedItems');
      const likedItems = stored ? JSON.parse(stored) : {};
      const itemId = item.id || item._id;
      likedItems[itemId] = !likedItems[itemId];
      await AsyncStorage.setItem('likedItems', JSON.stringify(likedItems));
      setIsLiked(likedItems[itemId]);
    } catch (err) {
      console.error('Error toggling like:', err);
    }
  };

  const handleAddToCart = () => {
    setAdding(true);
    addToCart({
      ...item,
      isDeal: true,
      price: item.dealPrice || item.basePrice || 0,
    });
    
    setTimeout(() => {
      setAdding(false);
      navigation.goBack();
    }, 500);
  };

  // Calculate discount percentage
  const discountPercent = item.originalPrice && item.dealPrice 
    ? Math.round(((item.originalPrice - item.dealPrice) / item.originalPrice) * 100)
    : null;

  return (
    <View className="flex-1 bg-dark">
      <ScrollView 
        className="flex-1" 
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Image Section */}
        <View className="relative" style={{ height: height * 0.45 }}>
          <Image 
            source={{ uri: item.image || 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600' }} 
            className="w-full h-full"
            resizeMode="cover"
          />
          
          {/* Gradient Overlay */}
          <LinearGradient
            colors={['rgba(15,15,15,0.3)', 'rgba(15,15,15,0.1)', 'rgba(15,15,15,0.7)', '#0f0f0f']}
            locations={[0, 0.3, 0.7, 1]}
            className="absolute inset-0"
          />
          
          {/* Top Bar */}
          <SafeAreaView className="absolute top-0 left-0 right-0 px-4 pt-2">
            <View className="flex-row justify-between items-center">
              {/* Back Button */}
              <TouchableOpacity 
                className="w-10 h-10 bg-white rounded-full items-center justify-center border border-white/20"
                onPress={() => navigation.goBack()}
              >
                <Ionicons name="arrow-back" size={22} color="black" />
              </TouchableOpacity>
              
              <View className="flex-row items-center gap-2">
                {/* Rating Badge */}
                <View className="bg-white px-3 py-1.5 rounded-full flex-row items-center border border-white/20">
                  <Ionicons name="star" size={14} color="#fbbf24" />
                  <Text className="text-black text-sm font-bold ml-1">{rating}</Text>
                </View>
                
                {/* Like Button */}
                <TouchableOpacity 
                  className="w-10 h-10 bg-dark/60 rounded-full items-center justify-center border border-white/20"
                  onPress={toggleLike}
                >
                  <Ionicons 
                    name={isLiked ? "heart" : "heart-outline"} 
                    size={20} 
                    color={isLiked ? "#ef4444" : "white"} 
                  />
                </TouchableOpacity>
                
                {/* Share Button */}
                <TouchableOpacity 
                  className="w-10 h-10 bg-dark/60 rounded-full items-center justify-center border border-white/20"
                >
                  <Ionicons name="share-outline" size={20} color="white" />
                </TouchableOpacity>
              </View>
            </View>
          </SafeAreaView>
          
          {/* Badges on Image */}
          <View className="absolute bottom-20 left-5 right-5">
            <View className="flex-row items-center mb-2">
              {/* Hot Deal Badge */}
              <View className="bg-primary px-3 py-1.5 rounded-full flex-row items-center mr-2">
                <Ionicons name="flame" size={14} color="white" />
                <Text className="text-white text-xs font-bold ml-1">HOT DEAL</Text>
              </View>
              
              {/* Discount Badge */}
              {discountPercent && (
                <View className="bg-green-500 px-3 py-1.5 rounded-full">
                  <Text className="text-white text-xs font-bold">{discountPercent}% OFF</Text>
                </View>
              )}
            </View>
          </View>
          
          {/* Title & Price Overlay */}
          <Animated.View 
            className="absolute bottom-4 left-5 right-5"
            style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}
          >
            <Text className="text-white text-3xl font-extrabold mb-1" numberOfLines={2}>
              {item.name}
            </Text>
            <View className="flex-row items-baseline">
              <Text className="text-primary text-3xl font-extrabold">
                Rs. {(item.dealPrice || 0).toFixed(0)}
              </Text>
              {item.originalPrice && (
                <Text className="text-gray-500 text-lg line-through ml-3">
                  Rs. {item.originalPrice.toFixed(0)}
                </Text>
              )}
            </View>
          </Animated.View>
        </View>

        {/* Content Section */}
        <Animated.View 
          className="px-5 pt-6"
          style={{ opacity: fadeAnim, transform: [{ scale: scaleAnim }] }}
        >
          {/* Description */}
          {item.description && (
            <View className="mb-6">
              <Text className="text-gray-400 text-base leading-7">
                {item.description}
              </Text>
            </View>
          )}

          {/* Stats Row */}
          <View className="flex-row justify-around bg-dark-200 rounded-2xl py-4 mb-6 border border-dark-300">
            <View className="items-center">
              <View className="w-10 h-10 bg-primary/20 rounded-full items-center justify-center mb-1">
                <Ionicons name="time-outline" size={20} color="#f97316" />
              </View>
              <Text className="text-white font-bold">15-20 min</Text>
              <Text className="text-gray-500 text-xs">Prep Time</Text>
            </View>
            <View className="items-center">
              <View className="w-10 h-10 bg-green-500/20 rounded-full items-center justify-center mb-1">
                <Ionicons name="restaurant-outline" size={20} color="#22c55e" />
              </View>
              <Text className="text-white font-bold">{item.productDetails?.length || item.products?.length || 0}</Text>
              <Text className="text-gray-500 text-xs">Items</Text>
            </View>
            <View className="items-center">
              <View className="w-10 h-10 bg-yellow-500/20 rounded-full items-center justify-center mb-1">
                <Ionicons name="star" size={20} color="#fbbf24" />
              </View>
              <Text className="text-white font-bold">{rating}</Text>
              <Text className="text-gray-500 text-xs">Rating</Text>
            </View>
          </View>

          {/* What's Included */}
          <View className="mb-6">
            <View className="flex-row items-center mb-4">
              <Ionicons name="restaurant" size={22} color="#f97316" />
              <Text className="text-white text-xl font-bold ml-2">What's Included</Text>
            </View>
            
            {item.productDetails && item.productDetails.length > 0 ? (
              <View className="flex-row flex-wrap justify-between">
                {item.productDetails.map((prod, idx) => (
                  <Animated.View 
                    key={idx} 
                    className="w-[48%] bg-dark-200 rounded-2xl mb-4 overflow-hidden border border-dark-300"
                    style={{ transform: [{ scale: scaleAnim }] }}
                  >
                    <Image 
                      source={{ uri: prod.image || 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=300' }}
                      className="w-full h-28 bg-dark-300"
                      resizeMode="cover" 
                    />
                    <View className="p-3">
                      <Text className="text-white font-bold text-sm" numberOfLines={1}>{prod.name}</Text>
                      {prod.category && (
                        <Text className="text-primary text-xs mt-1">{prod.category}</Text>
                      )}
                    </View>
                  </Animated.View>
                ))}
              </View>
            ) : item.products && item.products.length > 0 ? (
              <View className="bg-dark-200 rounded-2xl p-4 border border-dark-300">
                <View className="flex-row items-center">
                  <Ionicons name="checkbox-outline" size={20} color="#f97316" />
                  <Text className="text-gray-300 ml-2">{item.products.length} delicious items included</Text>
                </View>
              </View>
            ) : (
              <View className="bg-dark-200 rounded-2xl p-4 border border-dark-300">
                <Text className="text-gray-500 italic text-center">Details coming soon...</Text>
              </View>
            )}
          </View>
        </Animated.View>
      </ScrollView>

      {/* Bottom Action Bar */}
      <View className="absolute bottom-0 left-0 right-0 bg-dark border-t border-dark-300">
        <SafeAreaView edges={['bottom']} className="px-5 pt-4 pb-2">
          <View className="flex-row items-center justify-between mb-2">
            <View>
              <Text className="text-gray-500 text-xs">Total Price</Text>
              <Text className="text-white text-2xl font-extrabold">Rs. {(item.dealPrice || 0).toFixed(0)}</Text>
            </View>
            <TouchableOpacity 
              className={`flex-1 ml-4 bg-primary py-4 rounded-xl flex-row justify-center items-center ${adding ? 'opacity-70' : ''}`}
              onPress={handleAddToCart}
              disabled={adding}
              activeOpacity={0.85}
            >
              {adding ? (
                <Text className="text-white font-bold text-lg">Adding...</Text>
              ) : (
                <>
                  <Ionicons name="cart" size={22} color="white" />
                  <Text className="text-white font-bold text-lg ml-2">Add to Cart</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>
    </View>
  );
}
