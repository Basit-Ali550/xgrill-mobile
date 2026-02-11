import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export default function CustomerInfoModal({ visible, onClose, onSubmit, loading }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState({});

  const validate = () => {
    const newErrors = {};
    if (!name.trim()) newErrors.name = 'Name is required';
    if (!phone.trim()) newErrors.phone = 'Phone number is required';
    else if (phone.trim().length < 10) newErrors.phone = 'Enter a valid phone number';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    onSubmit(name.trim(), phone.trim());
  };

  const handleClose = () => {
    setName('');
    setPhone('');
    setErrors({});
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
        className="flex-1"
      >
        <View className="flex-1 bg-black/70 justify-end">
          <View className="bg-[#1a1a1a] rounded-t-3xl pt-6 pb-8 px-6 border-t border-orange-500/30">
            {/* Handle bar */}
            <View className="w-12 h-1 bg-gray-600 rounded-full self-center mb-6" />
            
            {/* Header */}
            <View className="items-center mb-6">
              <View className="w-16 h-16 bg-orange-500/10 rounded-full items-center justify-center mb-3">
                <Ionicons name="person-add" size={28} color="#f97316" />
              </View>
              <Text className="text-white text-xl font-bold">Welcome!</Text>
              <Text className="text-gray-400 text-sm text-center mt-1">
                Please enter your details to start ordering
              </Text>
            </View>
            
            {/* Name Input */}
            <View className="mb-4">
              <Text className="text-gray-400 text-xs font-bold uppercase mb-2 ml-1">Your Name</Text>
              <View className={`flex-row items-center bg-[#252525] rounded-2xl px-4 border ${errors.name ? 'border-red-500' : 'border-gray-700'}`}>
                <Ionicons name="person-outline" size={20} color="#9ca3af" />
                <TextInput
                  className="flex-1 text-white py-4 px-3 text-base"
                  placeholder="Enter your name"
                  placeholderTextColor="#666"
                  value={name}
                  onChangeText={(text) => {
                    setName(text);
                    if (errors.name) setErrors(prev => ({ ...prev, name: null }));
                  }}
                  autoFocus
                />
              </View>
              {errors.name && (
                <Text className="text-red-400 text-xs mt-1 ml-1">{errors.name}</Text>
              )}
            </View>
            
            {/* Phone Input */}
            <View className="mb-6">
              <Text className="text-gray-400 text-xs font-bold uppercase mb-2 ml-1">Phone Number</Text>
              <View className={`flex-row items-center bg-[#252525] rounded-2xl px-4 border ${errors.phone ? 'border-red-500' : 'border-gray-700'}`}>
                <Ionicons name="call-outline" size={20} color="#9ca3af" />
                <TextInput
                  className="flex-1 text-white py-4 px-3 text-base"
                  placeholder="03XX-XXXXXXX"
                  placeholderTextColor="#666"
                  value={phone}
                  onChangeText={(text) => {
                    setPhone(text);
                    if (errors.phone) setErrors(prev => ({ ...prev, phone: null }));
                  }}
                  keyboardType="phone-pad"
                />
              </View>
              {errors.phone && (
                <Text className="text-red-400 text-xs mt-1 ml-1">{errors.phone}</Text>
              )}
            </View>
            
            {/* Submit Button */}
            <TouchableOpacity 
              className="rounded-2xl overflow-hidden"
              onPress={handleSubmit}
              disabled={loading}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={['#f97316', '#ea580c']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                className="py-4 flex-row items-center justify-center"
              >
                {loading ? (
                  <Text className="text-white font-bold text-lg">Starting...</Text>
                ) : (
                  <>
                    <Ionicons name="restaurant" size={22} color="white" />
                    <Text className="text-white font-bold text-lg ml-2">Start Ordering</Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
            
            {/* Cancel */}
            <TouchableOpacity 
              className="mt-3 py-3 items-center" 
              onPress={handleClose}
            >
              <Text className="text-gray-500 text-sm">Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
