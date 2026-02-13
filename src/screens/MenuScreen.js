
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  View, Text, FlatList, TouchableOpacity, Image, 
  ActivityIndicator, RefreshControl, TextInput, ScrollView, Alert, Modal
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { productsAPI, dealsAPI, inventoryAPI } from '../api/client';
import { APP_NAME } from '../utils/config';
import { useCustomer } from '../context/CustomerContext';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';

// Derived filter lists
const getUniqueValues = (items, key) => {
  const values = items.map(item => item[key]).filter(Boolean);
  return ['All', ...new Set(values)];
};

// Generate simulated rating
const getSimulatedRating = (id) => {
  const hash = (id || 'default').split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return (4.0 + (hash % 10) / 10).toFixed(1);
};

export default function MenuScreen({ route }) {
  const [activeTab, setActiveTab] = useState('Menu');
  const [items, setItems] = useState([]); // Raw items from API
  const [filteredItems, setFilteredItems] = useState([]); // Display items
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeUnit, setActiveUnit] = useState('All');
  const [activeSize, setActiveSize] = useState('All');
  const [showFilterModal, setShowFilterModal] = useState(false);



  // Quantity Modal State
  const [quantityModalVisible, setQuantityModalVisible] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [selectedVariant, setSelectedVariant] = useState(null);

  const [likedItems, setLikedItems] = useState({});
  const { addToCart, goBackToDashboard, activeCustomer, switchCustomer, customers } = useCustomer();
  const navigation = useNavigation();
  
  const fetchingRef = useRef(false);

  // ─── Handle Route Params (Active Customer Force Switch) ───
  useEffect(() => {
    if (route.params?.customerId) {
      if (activeCustomer?.id !== route.params.customerId) {
        switchCustomer(route.params.customerId);
      } else {
        navigation.setParams({ customerId: undefined });
      }
    }
  }, [route.params?.customerId, activeCustomer, switchCustomer, navigation]);

  // ─── Handle initialTab param (e.g. from LandingScreen "View Deals") ───
  useEffect(() => {
    if (route.params?.initialTab) {
      setActiveTab(route.params.initialTab);
      navigation.setParams({ initialTab: undefined });
    }
  }, [route.params?.initialTab, navigation]);

  // Derived Filter Options
  const categories = React.useMemo(() => {
    if (activeTab === 'Deals') return [];
    return getUniqueValues(items, 'category');
  }, [items, activeTab]);

  const units = React.useMemo(() => {
    if (activeTab !== 'Retail') return [];
    return getUniqueValues(items, 'unitType');
  }, [items, activeTab]);

  const sizes = React.useMemo(() => {
    if (activeTab === 'Deals') return [];
    
    // Filter items by category if one is selected, so we only show relevant sizes
    let targetItems = items;
    if (selectedCategory !== 'All') {
      targetItems = items.filter(item => item.category === selectedCategory);
    }
    
    // For Menu (products), sizes are in variants
    // For Retail, assuming size is in variants or part of name/unit. 
    // Data mapping for Retail needs to include sizes if available.
    // Let's extract size from variants if checking raw products, or mapping.
    const allSizes = targetItems.flatMap(item => item.variants?.map(v => v.size) || []).filter(Boolean);
    return ['All', ...new Set(allSizes)];
  }, [items, activeTab, selectedCategory]);

  // Load liked items
  useEffect(() => {
    const loadLikedItems = async () => {
      try {
        const stored = await AsyncStorage.getItem('likedItems');
        if (stored) setLikedItems(JSON.parse(stored));
      } catch (err) {
        console.error('Error loading liked items:', err);
      }
    };
    loadLikedItems();
  }, []);

  const saveLikedItems = async (newLikedItems) => {
    try {
      await AsyncStorage.setItem('likedItems', JSON.stringify(newLikedItems));
    } catch (err) {
      console.error('Error saving liked items:', err);
    }
  };

  const toggleLike = useCallback((itemId) => {
    setLikedItems(prev => {
      const newLiked = { ...prev, [itemId]: !prev[itemId] };
      saveLikedItems(newLiked);
      return newLiked;
    });
  }, []);

  const fetchItems = useCallback(async (tab) => {
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    
    try {
      setLoading(true);
      setError(null);
      let res;
      let rawItems = [];
      
      if (tab === 'Deals') {
        res = await dealsAPI.getAll();
        rawItems = (res.data?.data || [])
          .filter(d => d.isActive)
          .map(d => ({ ...d, id: d.id || d._id }));

      } else if (tab === 'Retail') {
        res = await inventoryAPI.getAll();
        const inventoryItems = res.data?.data || [];
        
        // ─── Filter Logic ───sale items
        const saleItems = inventoryItems.filter(item => 
          item.product && 
          item.product.isServiceSupply !== true && 
          item.product.isActive !== false &&
          item.quantity > 0
        );
        
        rawItems = saleItems.map(item => ({
          id: item.product.id || item.product._id,
          inventoryId: item.id,
          name: item.product.name,
          image: item.product.image,
          basePrice: item.product.basePrice,
          category: item.product.category,
          brand: item.product.brand,
          unitType: item.product.unitType,
          quantity: item.quantity,
          lowStockThreshold: item.lowStockThreshold,
          variants: item.product.variants, // Include variants for size filtering
          isRetail: true,
        }));

      } else {
        // Menu - Fetch ALL for client-side filtering
        res = await productsAPI.getAll({});
        const allProducts = res.data?.data || [];
        rawItems = allProducts
          .filter(p => !p.isInventoryOnly && p.isActive !== false)
          .map(p => ({ ...p, id: p.id || p._id }));
      }
      
      setItems(rawItems);
    } catch (err) {
      console.error("Error fetching items:", err);
      setError("Failed to load items. Please pull to refresh.");
    } finally {
      setLoading(false);
      setRefreshing(false);
      fetchingRef.current = false;
    }
  }, []);

  // Initial Fetch on Tab Change
  useEffect(() => {
    fetchItems(activeTab);
    // Reset filters on tab change
    setSelectedCategory('All');
    setActiveUnit('All');
    setActiveSize('All');
    setSearchQuery('');
  }, [activeTab, fetchItems]);

  // Client-side Filtering Logic
  useEffect(() => {
    let result = items;

    // 1. Search (Menu only usually, but good for all?)
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(item => item.name.toLowerCase().includes(q));
    }

    // 2. Category
    if (selectedCategory !== 'All') {
      result = result.filter(item => item.category === selectedCategory);
    }

    // 3. Unit (Retail only)
    if (activeTab === 'Retail' && activeUnit !== 'All') {
      result = result.filter(item => item.unitType === activeUnit);
    }

    // 4. Size (Menu & Retail)
    if (activeSize !== 'All') {
      result = result.filter(item => 
         item.variants?.some(v => v.size === activeSize)
      );
    }

    setFilteredItems(result);
  }, [items, searchQuery, selectedCategory, activeUnit, activeSize, activeTab]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchingRef.current = false;
    fetchItems(activeTab);
  }, [activeTab, fetchItems]);

  const handleAddToCart = useCallback((item) => {
    // ─── Robustness Check: Recover Session if needed ───
    let currentCustomer = activeCustomer;

    // If no active customer in context, but we have a param, try to find and switch to them immediately
    if (!currentCustomer && route.params?.customerId) {
        console.log("⚠️ No active customer context. Attempting to recover from params:", route.params.customerId);
        const found = customers.find(c => c.id === route.params.customerId);
        if (found) {
            console.log("✅ Recovered customer from params. Switching...", found.name);
            switchCustomer(found.id);
            currentCustomer = found; // Use found customer for this operation
        }
    }

    if (!currentCustomer) {
      console.warn("❌ handleAddToCart failed: No customer selected.");
      Alert.alert(
        "No Customer Selected",
        "Please select a customer from the Orders dashboard first to start an order.",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Go to Dashboard", onPress: () => navigation.navigate('Orders') }
        ]
      );
      return;
    }

    // Prepare for Modal
    setSelectedProduct(item);
    setQuantity(1);
    
    // Default variant logic
    if (item.variants && item.variants.length > 0) {
       setSelectedVariant(item.variants[0]);
    } else {
       setSelectedVariant(null);
    }
    
    setQuantityModalVisible(true);
  }, [addToCart, activeCustomer, navigation, route.params?.customerId, customers, switchCustomer]);

  const confirmAddToCart = () => {
    if (!selectedProduct) return;
    
    let itemToAdd = {
      ...selectedProduct,
      id: selectedProduct.id || selectedProduct._id,
      isDeal: selectedProduct.dealPrice !== undefined,
      price: selectedProduct.dealPrice || selectedProduct.basePrice || selectedProduct.price || 0,
    };

    if (selectedVariant) {
       itemToAdd = {
          ...itemToAdd,
          id: `${itemToAdd.id}-${selectedVariant.size}`,
          price: selectedVariant.price,
          name: `${selectedProduct.name} (${selectedVariant.size})`,
          selectedVariant: selectedVariant
       };
    }
    
    if (!itemToAdd.id) {
        Alert.alert("Error", "Item has no valid ID and cannot be added.");
        return;
    }

    console.log(`🛒 Adding to cart: ${itemToAdd.name} x${quantity}`);
    addToCart(itemToAdd, quantity);
    setQuantityModalVisible(false);
  };

  // Render Deal Card
  const renderDealCard = ({ item }) => {
    const rating = getSimulatedRating(item.id || item._id || 'deal');
    const isLiked = likedItems[item.id || item._id];
    
    return (
      <TouchableOpacity 
        activeOpacity={0.9}
        onPress={() => navigation.navigate('DealDetail', { item })}
        className="bg-dark-200 rounded-2xl mb-4 overflow-hidden border border-primary/30 shadow-lg"
      >
        <View className="relative">
          <Image 
            source={{ uri: item.image || 'https://via.placeholder.com/400x200/333/f97316?text=Deal' }} 
            className="w-full h-44 bg-dark-300"
            resizeMode="cover"
          />
          <View className="absolute inset-0 bg-black/30" />
          
          {/* Hot Deal Badge */}
          <View className="absolute top-3 left-3 bg-primary px-3 py-1.5 rounded-full flex-row items-center">
            <Ionicons name="flame" size={14} color="white" />
            <Text className="text-white text-xs font-bold ml-1">HOT DEAL</Text>
          </View>
          
          {/* Rating Badge */}
          <View className="absolute top-3 right-14 bg-dark/80 px-2 py-1 rounded-full flex-row items-center">
            <Ionicons name="star" size={12} color="#fbbf24" />
            <Text className="text-white text-xs font-bold ml-1">{rating}</Text>
          </View>
          
          {/* Like Button */}
          <TouchableOpacity 
            className="absolute top-3 right-3 w-8 h-8 bg-dark/80 rounded-full items-center justify-center"
            onPress={() => toggleLike(item.id || item._id)}
          >
            <Ionicons 
              name={isLiked ? "heart" : "heart-outline"} 
              size={18} 
              color={isLiked ? "#ef4444" : "white"} 
            />
          </TouchableOpacity>
          
          {/* Price */}
          <View className="absolute bottom-3 right-3 bg-primary rounded-xl px-4 py-2">
            <Text className="text-white text-lg font-bold">Rs. {(item.dealPrice || 0).toFixed(0)}</Text>
          </View>
          <View className="absolute bottom-3 left-3">
            <Text className="text-white text-xl font-bold" numberOfLines={1}>{item.name}</Text>
          </View>
        </View>
        
        <View className="p-4">
          {item.description && (
            <Text className="text-gray-400 text-sm mb-3" numberOfLines={2}>{item.description}</Text>
          )}
          <View className="bg-dark-300/50 rounded-xl p-3 mb-4">
            <Text className="text-gray-500 text-xs font-bold uppercase mb-2 tracking-wider">What's Included</Text>
            {item.productDetails && item.productDetails.length > 0 ? (
              <View>
                {item.productDetails.slice(0, 2).map((prod, idx) => (
                  <View key={idx} className="flex-row items-center mb-1">
                    <View className="w-2 h-2 bg-primary rounded-full mr-2" />
                    <Text className="text-gray-300 text-sm flex-1">
                       {prod.name} {prod.size ? `(${prod.size})` : ''}
                    </Text>
                  </View>
                ))}
                {item.productDetails.length > 2 && (
                   <Text className="text-gray-500 text-xs ml-4 mt-1">+ {item.productDetails.length - 2} more items</Text>
                )}
              </View>
            ) : item.products && item.products.length > 0 ? (
              <Text className="text-gray-400 text-sm">{item.products.length} items included</Text>
            ) : (
              <Text className="text-gray-500 text-sm italic">Details not available</Text>
            )}
          </View>
          <TouchableOpacity 
            className="bg-primary/20 border border-primary/50 py-3 rounded-xl flex-row justify-center items-center"
            onPress={() => handleAddToCart(item)}
            activeOpacity={0.8}
          >
            <Ionicons name="cart" size={20} color="#f97316" />
            <Text className="text-primary font-bold ml-2">Add to Cart</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  // Render Retail Card
  const renderRetailCard = ({ item }) => {
    const rating = getSimulatedRating(item.id || item.inventoryId || 'retail');
    const isLiked = likedItems[item.id || item.inventoryId];
    
    return (
      <View className="bg-dark-200 rounded-2xl mb-4 overflow-hidden border border-green-500/30">
        <View className="relative">
          <Image 
            source={{ uri: item.image || 'https://via.placeholder.com/400x200/333/22c55e?text=Retail' }} 
            className="w-full h-36 bg-dark-300"
            resizeMode="cover"
          />
          <View className="absolute top-3 left-3 bg-green-500 px-3 py-1.5 rounded-full flex-row items-center">
            <Ionicons name="cube" size={14} color="white" />
            <Text className="text-white text-xs font-bold ml-1">RETAIL</Text>
          </View>
          
          {/* Rating */}
          <View className="absolute top-3 right-14 bg-dark/80 px-2 py-1 rounded-full flex-row items-center">
            <Ionicons name="star" size={12} color="#fbbf24" />
            <Text className="text-white text-xs font-bold ml-1">{rating}</Text>
          </View>
          
          {/* Like Button */}
          <TouchableOpacity 
            className="absolute top-3 right-3 w-8 h-8 bg-dark/80 rounded-full items-center justify-center"
            onPress={() => toggleLike(item.id || item.inventoryId)}
          >
            <Ionicons 
              name={isLiked ? "heart" : "heart-outline"} 
              size={18} 
              color={isLiked ? "#ef4444" : "white"} 
            />
          </TouchableOpacity>
          
          <View className={`absolute bottom-3 right-3 px-3 py-1.5 rounded-full ${
            item.quantity <= item.lowStockThreshold ? 'bg-orange-500' : 'bg-dark/80'
          }`}>
            <Text className="text-white text-xs font-bold">
              {item.quantity <= item.lowStockThreshold ? `Only ${item.quantity} left` : `${item.quantity} in stock`}
            </Text>
          </View>
        </View>
        <View className="p-4">
          <View className="flex-row justify-between items-start mb-2">
            <View className="flex-1 mr-3">
              <Text className="text-white text-lg font-bold" numberOfLines={2}>{item.name}</Text>
              {item.category && (
                <Text className="text-gray-500 text-xs mt-1">{item.category}</Text>
              )}
            </View>
            <Text className="text-green-400 text-xl font-bold">
              Rs. {(item.basePrice || 0).toFixed(0)}
            </Text>
          </View>
          <TouchableOpacity 
            className="bg-green-500/10 border border-green-500/50 py-3 rounded-xl flex-row justify-center items-center mt-2"
            onPress={() => handleAddToCart(item)}
            activeOpacity={0.7}
          >
            <Ionicons name="add-circle-outline" size={20} color="#22c55e" />
            <Text className="text-green-400 font-bold ml-2">Add to Cart</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // Render Product Card (Menu)
  const renderProductCard = ({ item }) => {
    const rating = getSimulatedRating(item.id || item._id || 'product');
    const isLiked = likedItems[item.id || item._id];
    
    return (
      <View className="bg-dark-200 rounded-2xl mb-4 overflow-hidden border border-dark-300">
        <View className="relative">
          <Image 
            source={{ uri: item.image || 'https://via.placeholder.com/400x200/333/eee?text=Product' }} 
            className="w-full h-36 bg-dark-300"
            resizeMode="cover"
          />
          
          {/* Category Badge */}
          {item.category && (
            <View className="absolute top-3 left-3 bg-dark/80 px-3 py-1 rounded-full">
              <Text className="text-gray-300 text-xs font-medium">{item.category}</Text>
            </View>
          )}
          
          {/* Rating Badge */}
          <View className="absolute top-3 right-14 bg-primary/90 px-2 py-1 rounded-full flex-row items-center">
            <Ionicons name="star" size={12} color="white" />
            <Text className="text-white text-xs font-bold ml-1">{rating}</Text>
          </View>
          
          {/* Like Button */}
          <TouchableOpacity 
            className="absolute top-3 right-3 w-8 h-8 bg-dark/80 rounded-full items-center justify-center"
            onPress={() => toggleLike(item.id || item._id)}
          >
            <Ionicons 
              name={isLiked ? "heart" : "heart-outline"} 
              size={18} 
              color={isLiked ? "#ef4444" : "white"} 
            />
          </TouchableOpacity>
        </View>
        
        <View className="p-4">
          <View className="flex-row justify-between items-start mb-2">
            <Text className="text-white text-lg font-bold flex-1 mr-3" numberOfLines={2}>
              {item.name}
            </Text>
            <Text className="text-primary text-xl font-bold">
              Rs. {(item.basePrice || item.price || 0).toFixed(0)}
            </Text>
          </View>
          
          {/* Display Sizes if available */}
          {item.variants && item.variants.length > 0 && (
             <View className="flex-row flex-wrap gap-1 mb-2">
                {item.variants.map((v, idx) => (
                    <View key={idx} className="bg-dark-300 px-2 py-1 rounded border border-dark-400">
                        <Text className="text-gray-400 text-[10px]">{v.size}</Text>
                    </View>
                ))}
             </View>
          )}
          {item.description && (
            <Text className="text-gray-400 text-sm mb-3" numberOfLines={2}>
              {item.description}
            </Text>
          )}
          <TouchableOpacity 
            className="bg-primary/10 border border-primary/50 py-3 rounded-xl flex-row justify-center items-center active:bg-primary/20"
            onPress={() => handleAddToCart(item)}
            activeOpacity={0.7}
          >
            <Ionicons name="add-circle-outline" size={20} color="#f97316" />
            <Text className="text-primary font-bold ml-2">Add to Cart</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const getRenderItem = useCallback(() => {
    if (activeTab === 'Deals') return renderDealCard;
    if (activeTab === 'Retail') return renderRetailCard;
    return renderProductCard;
  }, [activeTab, likedItems]);

  const tabs = [
    { key: 'Menu', icon: 'restaurant', label: 'Menu' },
    { key: 'Deals', icon: 'pricetag', label: 'Deals' },
    { key: 'Retail', icon: 'cube', label: 'Retail' },
  ];

  return (
    <SafeAreaView className="flex-1 bg-dark" edges={['top']}>
      {/* Custom Header */}
      <View className="px-4 py-3 bg-dark flex-row justify-between items-center">
        <View>
          <Text className="text-white text-2xl font-bold">{APP_NAME}</Text>
          {activeCustomer ? (
            <Text className="text-primary text-xs font-medium">Serving: {activeCustomer.name}</Text>
          ) : (
            <Text className="text-primary text-xs font-medium">Delicious Food & More</Text>
          )}
        </View>
        <TouchableOpacity 
          onPress={() => {
            goBackToDashboard();
            navigation.navigate('Orders');
          }}
          className="bg-dark-200 px-3 py-2 rounded-lg border border-dark-300 flex-row items-center"
        >
           <Ionicons name="apps-outline" size={18} color="#f97316" />
           <Text className="text-white ml-2 text-xs font-bold">Customers</Text>
        </TouchableOpacity>
      </View>

      {/* Tab Bar */}
      <View className="flex-row px-4 pb-3 gap-3">
        {tabs.map((tab) => (
          <TouchableOpacity 
            key={tab.key}
            onPress={() => {
              setActiveTab(tab.key);
              setSearchQuery('');
              setSelectedCategory('All');
            }}
            className={`flex-1 py-3 rounded-xl flex-row justify-center items-center ${
              activeTab === tab.key 
                ? tab.key === 'Retail' ? 'bg-green-500' : 'bg-primary' 
                : 'bg-dark-200 border border-dark-300'
            }`}
            activeOpacity={0.7}
          >
            <Ionicons 
              name={tab.icon} 
              size={18} 
              color={activeTab === tab.key ? 'white' : '#9ca3af'} 
            />
            <Text className={`ml-2 font-bold ${
              activeTab === tab.key ? 'text-white' : 'text-gray-400'
            }`}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Search & Filters */}
      <View className="px-4 pb-3">
        {/* Search Bar with Filter Button */}
        <View className="flex-row items-center gap-2 mb-3">
          <View className="flex-1 flex-row items-center bg-dark-200 rounded-xl px-4 border border-dark-300">
            <Ionicons name="search" size={20} color="#9ca3af" />
            <TextInput
              className="flex-1 py-3 px-3 text-white"
              placeholder={`Search ${activeTab.toLowerCase()}...`}
              placeholderTextColor="#6b7280"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={20} color="#9ca3af" />
              </TouchableOpacity>
            )}
          </View>

          {/* Filter Button */}
          <TouchableOpacity 
            onPress={() => setShowFilterModal(true)}
            className={`p-3 rounded-xl border ${
              (selectedCategory !== 'All' || activeUnit !== 'All' || activeSize !== 'All')
              ? 'bg-primary border-primary'
              : 'bg-dark-200 border-dark-300'
            }`}
          >
            <Ionicons 
              name="options" 
              size={20} 
              color={(selectedCategory !== 'All' || activeUnit !== 'All' || activeSize !== 'All') ? "white" : "#9ca3af"} 
            />
          </TouchableOpacity>
        </View>
        
        {/* Active Filters Summary (Optional - small chips if filtered) */}
        {(selectedCategory !== 'All' || activeUnit !== 'All' || activeSize !== 'All') && (
           <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-2">
              {selectedCategory !== 'All' && (
                <TouchableOpacity onPress={() => setSelectedCategory('All')} className="bg-primary/20 px-3 py-1 rounded-full border border-primary/50 mr-2 flex-row items-center">
                  <Text className="text-primary text-xs font-bold mr-1">{selectedCategory}</Text>
                  <Ionicons name="close" size={12} color="#f97316" />
                </TouchableOpacity>
              )}
              {activeUnit !== 'All' && (
                <TouchableOpacity onPress={() => setActiveUnit('All')} className="bg-green-500/20 px-3 py-1 rounded-full border border-green-500/50 mr-2 flex-row items-center">
                  <Text className="text-green-500 text-xs font-bold mr-1">{activeUnit}</Text>
                  <Ionicons name="close" size={12} color="#22c55e" />
                </TouchableOpacity>
              )}
              {activeSize !== 'All' && (
                <TouchableOpacity onPress={() => setActiveSize('All')} className="bg-purple-500/20 px-3 py-1 rounded-full border border-purple-500/50 mr-2 flex-row items-center">
                  <Text className="text-purple-500 text-xs font-bold mr-1">{activeSize}</Text>
                  <Ionicons name="close" size={12} color="#a855f7" />
                </TouchableOpacity>
              )}
           </ScrollView>
        )}
      </View>

      {/* Content */}
      {error ? (
        <View className="flex-1 justify-center items-center px-4">
          <Ionicons name="alert-circle-outline" size={50} color="#ef4444" />
          <Text className="text-red-500 mt-4 text-center">{error}</Text>
          <TouchableOpacity 
            className="mt-4 bg-primary/20 px-6 py-3 rounded-xl"
            onPress={onRefresh}
          >
            <Text className="text-primary font-bold">Retry</Text>
          </TouchableOpacity>
        </View>
      ) : loading && !refreshing ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color={activeTab === 'Retail' ? '#22c55e' : '#f97316'} />
          <Text className="text-gray-500 mt-4">Loading {activeTab}...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          renderItem={getRenderItem()}
          keyExtractor={(item) => (item._id || item.id || item.inventoryId || Math.random()).toString()}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
          refreshControl={
            <RefreshControl 
              refreshing={refreshing} 
              onRefresh={onRefresh} 
              tintColor={activeTab === 'Retail' ? '#22c55e' : '#f97316'} 
            />
          }
          ListEmptyComponent={
            <View className="flex-1 items-center justify-center mt-20">
              <Ionicons 
                name={activeTab === 'Deals' ? 'pricetag-outline' : activeTab === 'Retail' ? 'cube-outline' : 'fast-food-outline'} 
                size={60} 
                color="#333" 
              />
              <Text className="text-gray-500 mt-4 text-center text-lg">
                {searchQuery ? `No results for "${searchQuery}"` : `No ${activeTab.toLowerCase()} available`}
              </Text>
              <Text className="text-gray-600 mt-2 text-center text-sm">
                {activeTab === 'Retail' ? 'No sale items in inventory' : 'Check back later for updates'}
              </Text>
            </View>
          }
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Filter Modal */}
      <Modal
        visible={showFilterModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowFilterModal(false)}
      >
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-dark-200 rounded-t-3xl p-6 border-t border-dark-300 max-h-[80%]">
             <View className="flex-row justify-between items-center mb-6">
                <Text className="text-white text-xl font-bold">Filters</Text>
                <View className="flex-row items-center gap-4">
                  {(selectedCategory !== 'All' || activeUnit !== 'All' || activeSize !== 'All') && (
                    <TouchableOpacity 
                      onPress={() => {
                        setSelectedCategory('All');
                        setActiveUnit('All');
                        setActiveSize('All');
                      }}
                    >
                      <Text className="text-primary font-bold text-sm">Clear All</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity onPress={() => setShowFilterModal(false)}>
                     <Ionicons name="close" size={24} color="#999" />
                  </TouchableOpacity>
                </View>
             </View>

             <ScrollView showsVerticalScrollIndicator={false}>
                {/* Categories */}
                {categories.length > 1 && (
                  <View className="mb-6">
                    <Text className="text-gray-400 text-sm font-bold mb-3 uppercase tracking-wider">Categories</Text>
                    <View className="flex-row flex-wrap gap-2">
                      {categories.map((cat) => (
                        <TouchableOpacity
                          key={`cat-${cat}`}
                          onPress={() => setSelectedCategory(cat === selectedCategory ? 'All' : cat)}
                          className={`px-4 py-2 rounded-full border mb-2 ${
                            selectedCategory === cat 
                              ? 'bg-primary border-primary' 
                              : 'bg-dark-300 border-dark-400'
                          }`}
                        >
                          <Text className={`font-medium ${
                            selectedCategory === cat ? 'text-white' : 'text-gray-400'
                          }`}>
                            {cat}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                )}

                {/* Units (Retail Only) */}
                {units.length > 1 && (
                  <View className="mb-6">
                    <Text className="text-gray-400 text-sm font-bold mb-3 uppercase tracking-wider">Unit Type</Text>
                    <View className="flex-row flex-wrap gap-2">
                       {units.map((unit) => (
                          <TouchableOpacity
                            key={`unit-${unit}`}
                            onPress={() => setActiveUnit(unit === activeUnit ? 'All' : unit)}
                            className={`px-4 py-2 rounded-full border mb-2 ${
                              activeUnit === unit 
                                ? 'bg-green-600 border-green-600' 
                                : 'bg-dark-300 border-dark-400'
                            }`}
                          >
                            <Text className={`font-medium ${
                              activeUnit === unit ? 'text-white' : 'text-gray-400'
                            }`}>
                              {unit}
                            </Text>
                          </TouchableOpacity>
                        ))}
                    </View>
                  </View>
                )}

                 {/* Sizes */}
                {sizes.length > 1 && (
                  <View className="mb-6">
                     <Text className="text-gray-400 text-sm font-bold mb-3 uppercase tracking-wider">Size</Text>
                     <View className="flex-row flex-wrap gap-2">
                        {sizes.map((size) => (
                          <TouchableOpacity
                            key={`size-${size}`}
                            onPress={() => setActiveSize(size === activeSize ? 'All' : size)}
                            className={`px-4 py-2 rounded-full border mb-2 ${
                              activeSize === size 
                                ? 'bg-purple-600 border-purple-600' 
                                : 'bg-dark-300 border-dark-400'
                            }`}
                          >
                            <Text className={`font-medium ${
                              activeSize === size ? 'text-white' : 'text-gray-400'
                            }`}>
                              {size}
                            </Text>
                          </TouchableOpacity>
                        ))}
                     </View>
                  </View>
                )}
             </ScrollView>

             <TouchableOpacity 
                className="bg-primary py-4 rounded-xl items-center mt-2"
                onPress={() => setShowFilterModal(false)}
             >
                <Text className="text-white font-bold text-lg">Apply Filters</Text>
             </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Quantity & Variant Selection Modal */}
      <Modal
        visible={quantityModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setQuantityModalVisible(false)}
      >
        <View className="flex-1 bg-black/80 justify-center items-center px-4">
          <View className="bg-dark-200 w-full max-w-sm rounded-3xl p-6 border border-dark-300 shadow-2xl">
             {selectedProduct && (
               <>
                 <View className="flex-row justify-between items-start mb-4">
                    <View className="flex-1 mr-4">
                      <Text className="text-2xl font-bold text-white mb-1">{selectedProduct.name}</Text>
                      {selectedProduct.category && <Text className="text-primary font-medium">{selectedProduct.category}</Text>}
                    </View>
                    <Image 
                      source={{ uri: selectedProduct.image || 'https://via.placeholder.com/100' }} 
                      className="w-16 h-16 rounded-xl bg-dark-300" 
                    />
                 </View>

                 {/* Variant Selector */}
                 {selectedProduct.variants && selectedProduct.variants.length > 0 && (
                   <View className="mb-6">
                     <Text className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-3">Select Size</Text>
                     <View className="flex-row flex-wrap gap-2">
                       {selectedProduct.variants.map((variant, idx) => (
                         <TouchableOpacity
                           key={idx}
                           onPress={() => setSelectedVariant(variant)}
                           className={`px-4 py-2 rounded-xl border ${
                             selectedVariant?.size === variant.size 
                               ? 'bg-primary border-primary' 
                               : 'bg-dark-300 border-dark-400'
                           }`}
                         >
                           <Text className={`font-bold ${selectedVariant?.size === variant.size ? 'text-white' : 'text-gray-400'}`}>
                             {variant.size} - Rs. {variant.price}
                           </Text>
                         </TouchableOpacity>
                       ))}
                     </View>
                   </View>
                 )}

                 {/* Quantity Selector */}
                 <View className="mb-8">
                    <Text className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-3">Quantity</Text>
                    <View className="flex-row items-center justify-between bg-dark-300 rounded-xl p-2 border border-dark-400">
                        <TouchableOpacity 
                          onPress={() => setQuantity(Math.max(1, quantity - 1))}
                          className="w-12 h-12 bg-dark-400 rounded-lg items-center justify-center"
                        >
                          <Ionicons name="remove" size={24} color="white" />
                        </TouchableOpacity>
                        <Text className="text-3xl font-bold text-white">{quantity}</Text>
                        <TouchableOpacity 
                          onPress={() => setQuantity(quantity + 1)}
                          className="w-12 h-12 bg-primary rounded-lg items-center justify-center"
                        >
                          <Ionicons name="add" size={24} color="white" />
                        </TouchableOpacity>
                    </View>
                 </View>
                  
                 {/* Footer Actions */}
                 <View className="flex-row gap-3">
                   <TouchableOpacity 
                     className="flex-1 bg-dark-300 py-4 rounded-xl items-center border border-dark-400"
                     onPress={() => setQuantityModalVisible(false)}
                   >
                     <Text className="text-gray-400 font-bold">Cancel</Text>
                   </TouchableOpacity>
                   <TouchableOpacity 
                     className="flex-[2] bg-primary py-4 rounded-xl items-center flex-row justify-center"
                     onPress={confirmAddToCart}
                   >
                     <Ionicons name="cart" size={20} color="white" style={{ marginRight: 8 }} />
                     <Text className="text-white font-bold text-lg">
                       Add - Rs. {((selectedVariant?.price || selectedProduct.dealPrice || selectedProduct.basePrice || 0) * quantity).toFixed(0)}
                     </Text>
                   </TouchableOpacity>
                 </View>
               </>
             )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
