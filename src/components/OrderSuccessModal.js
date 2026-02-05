
import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, Modal, Animated, Dimensions, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const { width, height } = Dimensions.get('window');

// Firework particle component
const FireworkParticle = ({ delay, startX, startY, color }) => {
  const translateY = useRef(new Animated.Value(0)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const randomAngle = Math.random() * Math.PI * 2;
    const randomDistance = 50 + Math.random() * 150;
    const endX = Math.cos(randomAngle) * randomDistance;
    const endY = Math.sin(randomAngle) * randomDistance;

    Animated.sequence([
      Animated.delay(delay),
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: endX,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: endY,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, []);

  return (
    <Animated.View
      style={[
        styles.particle,
        {
          left: startX,
          top: startY,
          backgroundColor: color,
          opacity,
          transform: [{ translateX }, { translateY }, { scale }],
        },
      ]}
    />
  );
};

// Firework burst at a position
const FireworkBurst = ({ x, y, delay, colors }) => {
  const particles = [];
  const particleCount = 20;

  for (let i = 0; i < particleCount; i++) {
    const color = colors[Math.floor(Math.random() * colors.length)];
    particles.push(
      <FireworkParticle
        key={i}
        delay={delay + Math.random() * 200}
        startX={x}
        startY={y}
        color={color}
      />
    );
  }

  return <>{particles}</>;
};

// Fireworks container
const FireworksContainer = ({ colors }) => {
  const fireworks = [
    { x: width * 0.2, y: height * 0.15, delay: 0 },
    { x: width * 0.8, y: height * 0.2, delay: 300 },
    { x: width * 0.5, y: height * 0.1, delay: 600 },
    { x: width * 0.3, y: height * 0.25, delay: 900 },
    { x: width * 0.7, y: height * 0.3, delay: 1200 },
    { x: width * 0.15, y: height * 0.35, delay: 1500 },
    { x: width * 0.85, y: height * 0.12, delay: 1800 },
    { x: width * 0.5, y: height * 0.22, delay: 2100 },
  ];

  return (
    <View style={StyleSheet.absoluteFill}>
      {fireworks.map((fw, idx) => (
        <FireworkBurst
          key={idx}
          x={fw.x}
          y={fw.y}
          delay={fw.delay}
          colors={colors}
        />
      ))}
    </View>
  );
};

// Main modal content - separated so it only mounts when visible
const ModalContent = ({ onClose, onViewOrders }) => {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const [showFireworks, setShowFireworks] = useState(true);

  const fireworkColors = [
    '#f97316', '#22c55e', '#3b82f6', '#eab308', '#ec4899', '#8b5cf6', '#ef4444', '#06b6d4'
  ];

  useEffect(() => {
    console.log('=== ORDER SUCCESS MODAL MOUNTED ===');
    
    // Start animations immediately
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 5,
        useNativeDriver: true,
      }),
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 40,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View className="flex-1 bg-dark">
      {/* Fireworks Background */}
      {showFireworks && <FireworksContainer colors={fireworkColors} />}

      {/* Main Content */}
      <View className="flex-1 items-center justify-center px-8">
        {/* Animated Checkmark */}
        <Animated.View
          style={{
            transform: [{ scale: scaleAnim }, { rotate: spin }],
          }}
          className="mb-8"
        >
          <LinearGradient
            colors={['#22c55e', '#16a34a']}
            className="w-32 h-32 rounded-full items-center justify-center"
            style={{ shadowColor: '#22c55e', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.8, shadowRadius: 20 }}
          >
            <Ionicons name="checkmark" size={70} color="white" />
          </LinearGradient>
        </Animated.View>

        {/* Success Text */}
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          }}
          className="items-center"
        >
          <Text className="text-white text-4xl font-extrabold mb-2 text-center">
            Order Placed! 🎉
          </Text>
          <Text className="text-gray-400 text-lg text-center mb-2">
            Your delicious food is being prepared!
          </Text>
          <Text className="text-primary text-base font-medium">
            Thank you for your order
          </Text>
        </Animated.View>

        {/* Decorative Elements */}
        <Animated.View
          style={{ opacity: fadeAnim }}
          className="flex-row mt-8 mb-12"
        >
          <Text className="text-4xl mx-2">🍔</Text>
          <Text className="text-4xl mx-2">🍟</Text>
          <Text className="text-4xl mx-2">🥤</Text>
          <Text className="text-4xl mx-2">🍕</Text>
        </Animated.View>

        {/* Buttons */}
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          }}
          className="w-full"
        >
          <TouchableOpacity
            className="w-full py-4 rounded-2xl flex-row justify-center items-center overflow-hidden mb-4"
            onPress={onViewOrders}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={['#f97316', '#ea580c']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              className="absolute inset-0"
            />
            <Ionicons name="receipt" size={22} color="white" />
            <Text className="text-white font-bold text-lg ml-2">View My Orders</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="w-full py-4 rounded-2xl items-center border border-dark-300"
            onPress={onClose}
          >
            <Text className="text-gray-400 font-bold">Continue Shopping</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </View>
  );
};

// Main Celebration Modal - only renders content when visible
export default function OrderSuccessModal({ visible, onClose, onViewOrders }) {
  console.log('OrderSuccessModal render - visible:', visible);
  
  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="fade"
      onRequestClose={onClose}
    >
      <ModalContent onClose={onClose} onViewOrders={onViewOrders} />
    </Modal>
  );
}

const styles = StyleSheet.create({
  particle: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});
