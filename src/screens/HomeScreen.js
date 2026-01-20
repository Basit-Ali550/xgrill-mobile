import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  TextInput,
} from 'react-native';
import { productsAPI } from '../api/client';
import { useCart } from '../context/CartContext';
import { useSocket } from '../context/SocketContext';

export default function HomeScreen() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [categories, setCategories] = useState(['All']);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const { addToCart } = useCart();
  const { socket } = useSocket();

  // Fetch products on mount
  useEffect(() => {
    fetchProducts();
  }, []);

  // Listen for inventory updates
  useEffect(() => {
    if (!socket) return;

    socket.on('inventory_update', (data) => {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === data.productId
            ? { ...p, inventory: { ...p.inventory, quantity: data.quantity } }
            : p
        )
      );
    });

    socket.on('product_added', (product) => {
      setProducts((prev) => [product, ...prev]);
    });

    return () => {
      socket.off('inventory_update');
      socket.off('product_added');
    };
  }, [socket]);

  const fetchProducts = async () => {
    try {
      const response = await productsAPI.getAll();
      const data = response.data.data || [];
      setProducts(data);

      // Extract unique categories
      const cats = ['All', ...new Set(data.map((p) => p.category).filter(Boolean))];
      setCategories(cats);
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchProducts();
  }, []);

  // Filter products by category and search
  const filteredProducts = products.filter((p) => {
    const matchesCategory =
      selectedCategory === 'All' || p.category === selectedCategory;
    const matchesSearch =
      !searchQuery ||
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const renderProduct = ({ item }) => {
    const isOutOfStock = !item.inventory || item.inventory.quantity <= 0;

    return (
      <View className="bg-dark-100 rounded-2xl mb-4 overflow-hidden border border-dark-200">
        {item.image && (
          <Image
            source={{ uri: item.image }}
            className="w-full h-40"
            resizeMode="cover"
          />
        )}
        <View className="p-4">
          <Text className="text-white text-lg font-bold mb-1">{item.name}</Text>
          <Text className="text-primary text-xs mb-2">{item.category}</Text>
          <Text className="text-gray-400 text-sm mb-3" numberOfLines={2}>
            {item.description}
          </Text>
          <View className="flex-row justify-between items-center">
            <Text className="text-primary text-xl font-bold">
              Rs. {item.price}
            </Text>
            <TouchableOpacity
              className={`px-5 py-2 rounded-xl ${
                isOutOfStock ? 'bg-dark-300' : 'bg-primary'
              }`}
              onPress={() => !isOutOfStock && addToCart(item)}
              disabled={isOutOfStock}
            >
              <Text className="text-white font-semibold">
                {isOutOfStock ? 'Out of Stock' : '+ Add'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  const renderCategory = ({ item }) => (
    <TouchableOpacity
      className={`px-4 py-2 rounded-full mr-2 border ${
        selectedCategory === item
          ? 'bg-primary border-primary'
          : 'bg-dark-100 border-dark-200'
      }`}
      onPress={() => setSelectedCategory(item)}
    >
      <Text
        className={`text-sm font-medium ${
          selectedCategory === item ? 'text-white' : 'text-gray-400'
        }`}
      >
        {item}
      </Text>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View className="flex-1 justify-center items-center bg-dark">
        <ActivityIndicator size="large" color="#f97316" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-dark">
      {/* Search Bar */}
      <View className="px-4 pt-2 pb-1">
        <TextInput
          className="bg-dark-100 rounded-xl px-4 py-3 text-white border border-dark-200"
          placeholder="Search menu..."
          placeholderTextColor="#888"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Categories */}
      <FlatList
        horizontal
        data={categories}
        keyExtractor={(item) => item}
        renderItem={renderCategory}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 12 }}
      />

      {/* Products */}
      <FlatList
        data={filteredProducts}
        keyExtractor={(item) => item.id}
        renderItem={renderProduct}
        contentContainerStyle={{ padding: 16 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#f97316"
          />
        }
        ListEmptyComponent={
          <View className="items-center py-10">
            <Text className="text-4xl mb-2">🍔</Text>
            <Text className="text-gray-400">No products found</Text>
          </View>
        }
      />
    </View>
  );
}
