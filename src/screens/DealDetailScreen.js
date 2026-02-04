import React, { useState } from 'react';
import { View, Text, Image, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../context/CartContext';
import { useNavigation } from '@react-navigation/native';

export default function DealDetailScreen({ route }) {
  const { item } = route.params;
  const { addToCart } = useCart();
  const navigation = useNavigation();
  const [adding, setAdding] = useState(false);

  const handleAddToCart = () => {
    setAdding(true);
    addToCart({
      ...item,
      isDeal: true,
      price: item.dealPrice || item.basePrice || 0,
    });
    
    // Simulate feedback
    setTimeout(() => {
      setAdding(false);
      navigation.goBack();
    }, 500);
  };

  return (
    <SafeAreaView className="flex-1 bg-dark">
      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 100 }}>
        <View className="relative w-full h-96 bg-dark-200">
          <Image 
            source={{ uri: item.image || 'https://via.placeholder.com/400x300/333/f97316?text=Deal' }} 
            className="w-full h-full"
            resizeMode="cover"
          />
          <View className="absolute inset-0 bg-gradient-to-t from-dark via-transparent to-transparent opacity-80" />
          
          {/* Back Button */}
          <TouchableOpacity 
            className="absolute top-4 left-4 w-10 h-10 bg-dark/50 rounded-full items-center justify-center border border-white/20"
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>

          {/* Hot Deal Badge */}
          <View className="absolute top-4 right-4 bg-primary px-3 py-1.5 rounded-full flex-row items-center">
            <Ionicons name="flame" size={16} color="white" />
            <Text className="text-white text-xs font-bold ml-1">HOT DEAL</Text>
          </View>
        </View>

        {/* Content */}
        <View className="px-5 pt-6">
          <View className="flex-row justify-between items-start mb-4">
            <Text className="text-white text-3xl font-bold flex-1 mr-4">{item.name}</Text>
            <Text className="text-primary text-3xl font-bold">
              Rs. {(item.dealPrice || 0).toFixed(0)}
            </Text>
          </View>

          {item.description ? (
            <Text className="text-gray-400 text-base leading-6 mb-8">
              {item.description}
            </Text>
          ) : null}

          {/* Included Items */}
          <View className="bg-dark-200 rounded-3xl p-5 mb-6 border border-dark-300 shadow-2xl">
            <Text className="text-white text-xl font-bold mb-6 flex-row items-center border-b border-dark-300 pb-3">
              <Ionicons name="restaurant-outline" size={24} color="#f97316" />
              <Text className="ml-2"> What's Included</Text>
            </Text>
            
            {item.productDetails && item.productDetails.length > 0 ? (
              <View className="flex-row flex-wrap justify-between">
                {item.productDetails.map((prod, idx) => (
                  <View key={idx} className="w-[48%] bg-dark-300/40 rounded-2xl mb-4 overflow-hidden border border-dark-300">
                    <Image 
                      source={{ uri: prod.image || 'https://via.placeholder.com/300' }}
                      className="w-full h-36 bg-dark-300"
                      resizeMode="cover" 
                    />
                    <View className="p-3 items-center">
                      <Text className="text-white font-bold text-center text-lg mb-1" numberOfLines={1}>{prod.name}</Text>
                      {prod.category && (
                        <Text className="text-primary text-xs font-bold uppercase tracking-widest">{prod.category}</Text>
                      )}
                    </View>
                  </View>
                ))}
              </View>
            ) : item.products && item.products.length > 0 ? (
              <Text className="text-gray-400">{item.products.length} items included in this deal.</Text>
            ) : (
              <Text className="text-gray-500 italic">No specific details available.</Text>
            )}
          </View>
        </View>
      </ScrollView>

      {/* Bottom Action Bar */}
      <View className="absolute bottom-0 left-0 right-0 p-5 bg-dark-100 border-t border-dark-200">
        <TouchableOpacity 
          className={`w-full bg-primary py-4 rounded-xl flex-row justify-center items-center ${adding ? 'opacity-70' : ''}`}
          onPress={handleAddToCart}
          disabled={adding}
          activeOpacity={0.8}
        >
          {adding ? (
             <Text className="text-white font-bold text-lg">Adding...</Text>
          ) : (
            <>
              <Ionicons name="cart" size={24} color="white" />
              <Text className="text-white font-bold text-lg ml-2">Add Deal to Cart - Rs. {(item.dealPrice || 0).toFixed(0)}</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
