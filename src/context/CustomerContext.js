import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';

const CustomerContext = createContext(null);

let _nextId = 1;

export function CustomerProvider({ children }) {
  const [customers, setCustomers] = useState([]);
  const [activeCustomerId, setActiveCustomerId] = useState(null);

  // ─── Customer Management ──────────────────────────────────
  const addCustomer = useCallback((name, phone) => {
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
    setActiveCustomerId(id);
    return newCustomer;
  }, []);

  const switchCustomer = useCallback((id) => {
    setActiveCustomerId(id);
  }, []);

  const toggleCustomerStatus = useCallback((id) => {
    setCustomers(prev => prev.map(c => 
      c.id === id ? { ...c, isActive: !c.isActive } : c
    ));
  }, []);

  const removeCustomer = useCallback((id) => {
    setCustomers(prev => prev.filter(c => c.id !== id));
    setActiveCustomerId(prevActive => prevActive === id ? null : prevActive);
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
    if (!activeCustomerId) return;
    setCustomers(prev => prev.map(c => {
      if (c.id !== activeCustomerId) return c;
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
    }));
  }, [activeCustomerId]);

  const removeFromCart = useCallback((productId) => {
    if (!activeCustomerId) return;
    setCustomers(prev => prev.map(c => {
      if (c.id !== activeCustomerId) return c;
      return { ...c, cart: c.cart.filter(item => item.id !== productId) };
    }));
  }, [activeCustomerId]);

  const updateQuantity = useCallback((productId, quantity) => {
    if (!activeCustomerId) return;
    setCustomers(prev => prev.map(c => {
      if (c.id !== activeCustomerId) return c;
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
  }, [activeCustomerId]);

  const clearActiveCart = useCallback(() => {
    if (!activeCustomerId) return;
    setCustomers(prev => prev.map(c => {
      if (c.id !== activeCustomerId) return c;
      return { ...c, cart: [] };
    }));
  }, [activeCustomerId]);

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
