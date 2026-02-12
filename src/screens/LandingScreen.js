
import React, { useEffect, useRef, useState } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  Image, 
  Animated, 
  Dimensions,
  FlatList,
  ActivityIndicator,
  StatusBar,
  ScrollView
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { dealsAPI, productsAPI } from '../api/client';
import { APP_NAME } from '../utils/config';

const { width, height } = Dimensions.get('window');

// Attractive taglines that rotate
const TAGLINES = [
  "Where Every Bite is a Delight! 🍔",
  "Taste the Difference, Feel the Love! ❤️",
  "Fresh • Flavorful • Fast 🔥",
];

// Colorful backgrounds for product cards (like the reference)
const CARD_COLORS = [
  ['#fce7f3', '#fbcfe8'], // Pink
  ['#fef3c7', '#fde68a'], // Yellow
  ['#d1fae5', '#a7f3d0'], // Green
  ['#dbeafe', '#bfdbfe'], // Blue
  ['#fae8ff', '#f5d0fe'], // Purple
];

export default function LandingScreen() {
  const navigation = useNavigation();
  const [deals, setDeals] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [taglineIndex, setTaglineIndex] = useState(0);
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const heroSlide = useRef(new Animated.Value(30)).current;
  const logoScale = useRef(new Animated.Value(0.5)).current;
  const contentSlide = useRef(new Animated.Value(50)).current;
  const taglineOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Fetch data
    const fetchData = async () => {
      try {
        const [dealsRes, productsRes] = await Promise.all([
          dealsAPI.getAll(),
          productsAPI.getAll()
        ]);
        const activeDeals = (dealsRes.data?.data || []).filter(d => d.isActive).slice(0, 5);
        const menuProducts = (productsRes.data?.data || [])
          .filter(p => !p.isInventoryOnly && p.isActive !== false)
          .slice(0, 4);
        setDeals(activeDeals);
        setProducts(menuProducts);
      } catch (err) {
        console.error('Error fetching data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();

    // Animations
    Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        tension: 60,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        delay: 300,
        useNativeDriver: true,
      }),
      Animated.timing(heroSlide, {
        toValue: 0,
        duration: 600,
        delay: 300,
        useNativeDriver: true,
      }),
      Animated.timing(contentSlide, {
        toValue: 0,
        duration: 700,
        delay: 500,
        useNativeDriver: true,
      }),
    ]).start();

    // Rotate taglines
    const interval = setInterval(() => {
      Animated.timing(taglineOpacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start(() => {
        setTaglineIndex(prev => (prev + 1) % TAGLINES.length);
        Animated.timing(taglineOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }).start();
      });
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  const handleExploreMenu = () => {
    navigation.navigate('Main', { screen: 'Menu' });
  };

  const handleViewDeals = () => {
    navigation.navigate('Main', { screen: 'Menu', params: { initialTab: 'Deals' } });
  };

  // Colorful product card (like reference image)
  const renderProductCard = ({ item, index }) => {
    const colors = CARD_COLORS[index % CARD_COLORS.length];
    return (
      <TouchableOpacity 
        className="mr-3 w-36 rounded-2xl overflow-hidden shadow-lg"
        activeOpacity={0.9}
        onPress={handleExploreMenu}
      >
        <LinearGradient colors={colors} className="p-3 h-44">
          <Text className="text-dark font-bold text-sm" numberOfLines={2}>
            {item.name}
          </Text>
          <Text className="text-orange-600 font-bold text-base mt-1">
            Rs. {(item.basePrice || item.price || 0).toFixed(0)}
          </Text>
          <Image 
            source={{ uri: item.image || 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=200' }}
            className="w-24 h-24 rounded-xl mt-auto self-center"
            resizeMode="cover"
          />
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  // Deal card with dark theme
  const renderDealCard = ({ item }) => (
    <TouchableOpacity 
      className="mr-3 w-52 bg-dark-200 rounded-2xl overflow-hidden border border-primary/30"
      activeOpacity={0.9}
      onPress={() => navigation.navigate('DealDetail', { item })}
    >
      <View className="relative">
        <Image 
          source={{ uri: item.image || 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=300' }}
          className="w-full h-24"
          resizeMode="cover"
        />
        <View className="absolute top-2 left-2 bg-primary px-2 py-0.5 rounded-full flex-row items-center">
          <Ionicons name="flame" size={10} color="white" />
          <Text className="text-white text-[9px] font-bold ml-0.5">HOT DEAL</Text>
        </View>
        <View className="absolute bottom-2 right-2 bg-primary rounded-lg px-2 py-0.5">
          <Text className="text-white font-bold text-xs">Rs. {(item.dealPrice || 0).toFixed(0)}</Text>
        </View>
      </View>
      <View className="p-2">
        <Text className="text-white font-bold text-sm" numberOfLines={1}>{item.name}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View className="flex-1 bg-dark">
      <StatusBar barStyle="light-content" />
      
      <ScrollView 
        className="flex-1" 
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Hero Section */}
        <View className="h-80 relative overflow-hidden">
          <Image
            source={{ uri: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800' }}
            className="w-full h-full"
            resizeMode="cover"
          />
          
          {/* Gradient Overlay */}
          <LinearGradient
            colors={['rgba(15,15,15,0.2)', 'rgba(15,15,15,0.6)', '#0f0f0f']}
            locations={[0, 0.5, 1]}
            className="absolute inset-0"
          />

          {/* Top Profile Icon */}
          <SafeAreaView className="absolute top-0 left-0 right-0 p-4">
             <View className="flex-row justify-end">
                <TouchableOpacity 
                  className="bg-black/30 p-2.5 rounded-full backdrop-blur-md border border-white/10"
                  onPress={() => navigation.navigate('Main', { screen: 'Profile' })}
                >
                  <Ionicons name="person" size={20} color="white" />
                </TouchableOpacity>
             </View>
          </SafeAreaView>
          
          {/* Hero Content */}
          <SafeAreaView className="absolute inset-0 justify-end pb-4 px-5" pointerEvents="box-none">
            <Animated.View 
              style={{ 
                opacity: fadeAnim,
                transform: [{ translateY: heroSlide }]
              }}
              className="items-center"
            >
              {/* Logo */}
              <Animated.View 
                style={{ transform: [{ scale: logoScale }] }}
                className="w-20 h-20 rounded-2xl items-center justify-center mb-3 shadow-2xl overflow-hidden"
              >
                <LinearGradient
                  colors={['#f97316', '#ea580c', '#c2410c']}
                  className="w-full h-full items-center justify-center"
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <Ionicons name="flame" size={40} color="white" />
                </LinearGradient>
              </Animated.View>
              
              {/* Brand Name */}
              <Animated.Text 
                style={{ transform: [{ scale: logoScale }] }}
                className="text-white text-4xl font-extrabold tracking-tight"
              >
                {APP_NAME}
              </Animated.Text>
              
              {/* Rotating Tagline */}
              <Animated.Text 
                style={{ opacity: taglineOpacity }}
                className="text-primary text-base font-semibold mt-2 text-center"
              >
                {TAGLINES[taglineIndex]}
              </Animated.Text>
            </Animated.View>
          </SafeAreaView>
        </View>

        {/* Content Section */}
        <View className="px-5 pt-5 pb-4">
          {/* Best Sellers / Featured Products */}
          <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: contentSlide }] }}>
            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-white text-xl font-bold">Best Sellers</Text>
              <TouchableOpacity onPress={handleExploreMenu} className="flex-row items-center">
                <Text className="text-primary font-semibold text-sm">View All</Text>
                <Ionicons name="chevron-forward" size={16} color="#f97316" />
              </TouchableOpacity>
            </View>
            
            {loading ? (
              <ActivityIndicator size="small" color="#f97316" className="h-44" />
            ) : products.length > 0 ? (
              <FlatList
                data={products}
                renderItem={renderProductCard}
                keyExtractor={(item) => (item._id || item.id).toString()}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingRight: 16 }}
              />
            ) : (
              <View className="h-44 bg-dark-200 rounded-2xl items-center justify-center border border-dark-300">
                <Ionicons name="fast-food-outline" size={32} color="#666" />
                <Text className="text-gray-500 mt-2">No products available</Text>
              </View>
            )}
          </Animated.View>

          {/* Hot Deals Section */}
          <Animated.View 
            style={{ opacity: fadeAnim, transform: [{ translateY: contentSlide }] }}
            className="mt-6"
          >
            <View className="flex-row justify-between items-center mb-3">
              <View className="flex-row items-center">
                <Ionicons name="flame" size={20} color="#f97316" />
                <Text className="text-white text-xl font-bold ml-2">Hot Deals</Text>
              </View>
              <TouchableOpacity onPress={handleViewDeals} className="flex-row items-center">
                <Text className="text-primary font-semibold text-sm">View All</Text>
                <Ionicons name="chevron-forward" size={16} color="#f97316" />
              </TouchableOpacity>
            </View>
            
            {loading ? (
              <ActivityIndicator size="small" color="#f97316" className="h-32" />
            ) : deals.length > 0 ? (
              <FlatList
                data={deals}
                renderItem={renderDealCard}
                keyExtractor={(item) => (item._id || item.id).toString()}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingRight: 16 }}
              />
            ) : (
              <View className="h-32 bg-dark-200 rounded-2xl items-center justify-center border border-dark-300">
                <Ionicons name="pricetag-outline" size={32} color="#666" />
                <Text className="text-gray-500 mt-2">No deals available</Text>
              </View>
            )}
          </Animated.View>

          {/* Why Choose Us */}
          <Animated.View 
            style={{ opacity: fadeAnim }}
            className="mt-6 bg-dark-200 rounded-2xl p-4 border border-dark-300"
          >
            <Text className="text-white text-lg font-bold mb-3 text-center">Why Choose Us?</Text>
            <View className="flex-row justify-around">
              <View className="items-center">
                <View className="w-12 h-12 bg-primary/20 rounded-full items-center justify-center mb-1">
                  <Ionicons name="time-outline" size={24} color="#f97316" />
                </View>
                <Text className="text-gray-400 text-xs">15 Min</Text>
                <Text className="text-gray-500 text-[10px]">Delivery</Text>
              </View>
              <View className="items-center">
                <View className="w-12 h-12 bg-green-500/20 rounded-full items-center justify-center mb-1">
                  <Ionicons name="leaf-outline" size={24} color="#22c55e" />
                </View>
                <Text className="text-gray-400 text-xs">Fresh</Text>
                <Text className="text-gray-500 text-[10px]">Ingredients</Text>
              </View>
              <View className="items-center">
                <View className="w-12 h-12 bg-blue-500/20 rounded-full items-center justify-center mb-1">
                  <Ionicons name="star-outline" size={24} color="#3b82f6" />
                </View>
                <Text className="text-gray-400 text-xs">4.8 ⭐</Text>
                <Text className="text-gray-500 text-[10px]">Rating</Text>
              </View>
              <View className="items-center">
                <View className="w-12 h-12 bg-purple-500/20 rounded-full items-center justify-center mb-1">
                  <Ionicons name="gift-outline" size={24} color="#a855f7" />
                </View>
                <Text className="text-gray-400 text-xs">Best</Text>
                <Text className="text-gray-500 text-[10px]">Offers</Text>
              </View>
            </View>
          </Animated.View>
        </View>

        {/* CTA Buttons */}
        <View className="px-5 pb-8 pt-2">
          <TouchableOpacity 
            className="py-4 rounded-2xl flex-row items-center justify-center mb-3 shadow-xl overflow-hidden"
            onPress={handleExploreMenu}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={['#f97316', '#ea580c']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              className="absolute inset-0"
            />
            <Ionicons name="restaurant" size={22} color="white" />
            <Text className="text-white font-bold text-lg ml-2">Explore Full Menu</Text>
            <Ionicons name="arrow-forward" size={20} color="white" style={{ marginLeft: 8 }} />
          </TouchableOpacity>

          <TouchableOpacity 
            className="bg-dark-200 border-2 border-primary/40 py-4 rounded-2xl flex-row items-center justify-center"
            onPress={handleViewDeals}
            activeOpacity={0.85}
          >
            <Ionicons name="pricetag" size={20} color="#f97316" />
            <Text className="text-primary font-bold text-lg ml-2">View All Deals</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}
