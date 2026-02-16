
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, TextInput, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useCustomer } from '../context/CustomerContext';

export default function NewCustomerModal({ visible, onClose }) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const { addCustomer } = useCustomer();
  const navigation = useNavigation();

  const startNewCustomer = () => {
    if (!customerName.trim()) {
      Alert.alert("Error", "Please enter customer name");
      return;
    }

    if (!customerPhone.trim()) {
      Alert.alert("Error", "Please enter phone number");
      return;
    }
    if (customerPhone.trim().length < 11) {
      Alert.alert("Error", "Phone number must be at least 11 digits");
      return;
    }

    const newCustomer = addCustomer(customerName, customerPhone);
    setCustomerName('');
    setCustomerPhone('');
    onClose();
    
    // Navigate to Menu (Main -> Home)
    // If we are already in Main, navigate('Home') switches tab.
    // If we are in Landing, navigate('Main') pushes Main.
    // Safest is navigate('Main', { screen: 'Home' })
    // Navigate to Menu (Product list) to start ordering
    navigation.navigate('Main', { screen: 'Menu', params: { customerId: newCustomer.id } });
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView 
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          className="flex-1 justify-end"
      >
          <View className="flex-1 bg-black/50 justify-end">
              <View className="bg-dark-200 rounded-t-3xl p-6 border-t border-dark-300">
                  <View className="flex-row justify-between items-center mb-6">
                      <Text className="text-white text-xl font-bold">New Customer</Text>
                      <TouchableOpacity onPress={onClose}>
                          <Ionicons name="close" size={24} color="#999" />
                      </TouchableOpacity>
                  </View>

                  <Text className="text-gray-400 text-sm mb-2">Customer Name</Text>
                  <TextInput
                      className="bg-dark-300 text-white p-4 rounded-xl mb-4 border border-dark-400"
                      placeholder="Enter name (e.g. Table 5 or John)"
                      placeholderTextColor="#666"
                      value={customerName}
                      onChangeText={setCustomerName}
                      autoFocus
                  />

                  <Text className="text-gray-400 text-sm mb-2">Phone Number <Text className="text-red-500">*</Text></Text>
                  <TextInput
                      className="bg-dark-300 text-white p-4 rounded-xl mb-6 border border-dark-400"
                      placeholder="Enter phone number (min 11 digits)"
                      placeholderTextColor="#666"
                      value={customerPhone}
                      onChangeText={setCustomerPhone}
                      keyboardType="phone-pad"
                  />

                  <TouchableOpacity 
                      className="bg-primary py-4 rounded-xl items-center mb-4"
                      onPress={startNewCustomer}
                  >
                      <Text className="text-white font-bold text-lg">Start Order</Text>
                  </TouchableOpacity>
              </View>
          </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
