import React, { createContext, useContext, useState, useCallback, useMemo, useEffect, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { View, ActivityIndicator } from 'react-native';

const CustomerContext = createContext(null);
const STORAGE_KEY = '@xgrill_customers_v1';

let _nextId = 1;

export function CustomerProvider({ children }) {
  const [customers, setCustomers] = useState([]);
  const [activeCustomerId, setActiveCustomerId] = useState(null);
  const activeCustomerIdRef = useRef(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const loadData = async () => {
      try {
        console.log("💾 Hydrating customer data from storage...");
        const jsonValue = await AsyncStorage.getItem(STORAGE_KEY);
        if (jsonValue != null) {
          const data = JSON.parse(jsonValue);
          if (data) {
            console.log(`✅ Loaded ${data.customers?.length} customers. Active ID: ${data.activeCustomerId}`);
            setCustomers(Array.isArray(data.customers) ? data.customers : []);
            activeCustomerIdRef.current = data.activeCustomerId || null;
            setActiveCustomerId(data.activeCustomerId || null);
            
            // Restore _nextId based on highest ID to avoid collisions
            if (Array.isArray(data.customers) && data.customers.length > 0) {
               const maxId = data.customers.reduce((max, c) => {
                   if (!c || !c.id) return max;
                   const parts = c.id.split('_');
                   const num = parseInt(parts[parts.length - 1], 10);
                   return !isNaN(num) && num > max ? num : max;
               }, 0);
               _nextId = maxId + 1;
            }
          }
        } else {
             console.log("ℹ️ No saved customer data found.");
        }
      } catch (e) {
        console.error("❌ Failed to load customer data", e);
        // Fallback to empty state
        setCustomers([]);
        activeCustomerIdRef.current = null;
        setActiveCustomerId(null);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // 2. Persist on Change
  useEffect(() => {
    if (loading) return; // Don't save empty state during loading
    const saveData = async () => {
      try {
        const data = {
          customers,
          activeCustomerId
        };
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch (e) {
        console.error("Failed to save customer data", e);
      }
    };
    saveData();
  }, [customers, activeCustomerId, loading]);

  // ─── Customer Management ──────────────────────────────────
  const addCustomer = useCallback((name, phone) => {
    // Check if active local customer with same name already exists to prevent dupes on restart if user tries to "add" again
    // properly handled by component logic usually, but good to know.
    const id = `cust_${Date.now()}_${_nextId++}`;
    const newCustomer = {
      id,
      name: name.trim(),
      phone: (phone || '').trim(),
      cart: [],
      createdAt: new Date().toISOString(),
      isActive: true,
    };
    setCustomers(prev => [...prev, newCustomer]);
    activeCustomerIdRef.current = id;
    setActiveCustomerId(id);
    return newCustomer;
  }, []);

  const switchCustomer = useCallback((id) => {
    activeCustomerIdRef.current = id;
    setActiveCustomerId(id);
  }, []);

  const toggleCustomerStatus = useCallback((id) => {
    setCustomers(prev => prev.map(c => 
      c.id === id ? { ...c, isActive: !c.isActive } : c
    ));
  }, []);

  const removeCustomer = useCallback((id) => {
    setCustomers(prev => prev.filter(c => c.id !== id));
    setActiveCustomerId(prevActive => {
      const newId = prevActive === id ? null : prevActive;
      activeCustomerIdRef.current = newId;
      return newId;
    });
  }, []);

  const goBackToDashboard = useCallback(() => {
    // We do NOT clear active customer here anymore.
    // This allows the waiter to go to Dashboard > Cart and still see the last active customer's cart.
    // setActiveCustomerId(null); 
  }, []);

  // ─── Active Customer ──────────────────────────────────────
  const activeCustomer = useMemo(() => {
    return customers.find(c => c.id === activeCustomerId) || null;
  }, [customers, activeCustomerId]);

  const addToCart = useCallback((product) => {
    const currentId = activeCustomerIdRef.current;
    console.log(`📦 addToCart called. activeCustomerId=${currentId}, product.id=${product.id}, product.name=${product.name}`);
    if (!currentId) {
      console.warn('⚠️ addToCart: No activeCustomerId, returning early');
      return;
    }
    setCustomers(prev => {
      const customer = prev.find(c => c.id === currentId);
      if (!customer) {
        console.warn(`⚠️ addToCart: Customer ${currentId} not found in customers array`);
        return prev;
      }
      console.log(`✅ addToCart: Found customer ${customer.name}, current cart size: ${customer.cart.length}`);
      return prev.map(c => {
        if (c.id !== currentId) return c;
        const existingItem = c.cart.find(item => item.id === product.id);
        if (existingItem) {
          return {
            ...c,
            cart: c.cart.map(item =>
              item.id === product.id
                ? { ...item, quantity: item.quantity + 1 }
                : item
            ),
          };
        }
        return { ...c, cart: [...c.cart, { ...product, quantity: 1 }] };
      });
    });
  }, []); // No dependencies needed — uses ref for latest activeCustomerId

  const removeFromCart = useCallback((productId) => {
    const currentId = activeCustomerIdRef.current;
    if (!currentId) return;
    setCustomers(prev => prev.map(c => {
      if (c.id !== currentId) return c;
      return { ...c, cart: c.cart.filter(item => item.id !== productId) };
    }));
  }, []);

  const updateQuantity = useCallback((productId, quantity) => {
    const currentId = activeCustomerIdRef.current;
    if (!currentId) return;
    setCustomers(prev => prev.map(c => {
      if (c.id !== currentId) return c;
      if (quantity <= 0) {
        return { ...c, cart: c.cart.filter(item => item.id !== productId) };
      }
      return {
        ...c,
        cart: c.cart.map(item =>
          item.id === productId ? { ...item, quantity } : item
        ),
      };
    }));
  }, []);

  const clearActiveCart = useCallback(() => {
    const currentId = activeCustomerIdRef.current;
    if (!currentId) return;
    setCustomers(prev => prev.map(c => {
      if (c.id !== currentId) return c;
      return { ...c, cart: [] };
    }));
  }, []);

  // ─── Derived Cart Values ──────────────────────────────────
  const activeCart = activeCustomer?.cart || [];

  const activeCartTotal = useMemo(() => {
    return activeCart.reduce(
      (sum, item) => sum + (item.price || 0) * (item.quantity || 0),
      0
    );
  }, [activeCart]);

  const activeCartCount = useMemo(() => {
    return activeCart.reduce((sum, item) => sum + (item.quantity || 0), 0);
  }, [activeCart]);

  const hasActiveCustomer = Boolean(activeCustomer);

  const value = {
    // Customer management
    customers,
    activeCustomer,
    activeCustomerId,
    hasActiveCustomer,
    addCustomer,
    switchCustomer,
    toggleCustomerStatus,
    removeCustomer,
    goBackToDashboard,

    // Cart (for active customer)
    cart: activeCart,
    items: activeCart,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart: clearActiveCart,
    total: activeCartTotal,
    totalAmount: activeCartTotal,
    itemCount: activeCartCount,
  };

  if (loading) {
     return (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#111' }}>
           <ActivityIndicator size="large" color="#f97316" />
        </View>
     );
  }

  return <CustomerContext.Provider value={value}>{children}</CustomerContext.Provider>;
}

export function useCustomer() {
  const context = useContext(CustomerContext);
  if (!context) {
    throw new Error('useCustomer must be used within CustomerProvider');
  }
  return context;
}

// Backward-compatible useCart hook — same interface as old CartContext
export function useCart() {
  const context = useContext(CustomerContext);
  if (!context) {
    return {
      items: [],
      cart: [],
      addToCart: () => {},
      removeFromCart: () => {},
      updateQuantity: () => {},
      clearCart: () => {},
      total: 0,
      totalAmount: 0,
      itemCount: 0,
    };
  }
  return context;
}
