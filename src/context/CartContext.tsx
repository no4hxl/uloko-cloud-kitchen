import React, { createContext, useContext, useState, useEffect } from 'react';
import { CartItem, Product, DeliveryZone } from '@/types';
import { INITIAL_DELIVERY_ZONES } from '@/data/mockData';

interface CartContextType {
  items: CartItem[];
  addItem: (product: Product) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  totalItemCount: number;
  subtotalKobo: number;
  deliveryZone: DeliveryZone;
  setDeliveryZone: (zone: DeliveryZone) => void;
  deliveryFeeKobo: number;
  totalKobo: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  getItemQuantity: (productId: string) => number;
}

const CART_STORAGE_KEY = 'uloko_cart_v1';
const ZONE_STORAGE_KEY = 'uloko_zone_v1';

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [deliveryZone, setDeliveryZoneState] = useState<DeliveryZone>(() => {
    try {
      const saved = localStorage.getItem(ZONE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const match = INITIAL_DELIVERY_ZONES.find(z => z.id === parsed.id);
        if (match) return match;
      }
    } catch {
      // Fallback
    }
    return INITIAL_DELIVERY_ZONES[0];
  });

  const [isCartOpen, setIsCartOpen] = useState(false);

  // Sync cart to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items]);

  // Sync delivery zone to localStorage
  const setDeliveryZone = (zone: DeliveryZone) => {
    setDeliveryZoneState(zone);
    try {
      localStorage.setItem(ZONE_STORAGE_KEY, JSON.stringify(zone));
    } catch {
      // ignore
    }
  };

  const addItem = (product: Product) => {
    if (!product.isAvailable) return;
    setItems((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const removeItem = (productId: string) => {
    setItems((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(productId);
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
  };

  const clearCart = () => {
    setItems([]);
  };

  const getItemQuantity = (productId: string): number => {
    const item = items.find((i) => i.product.id === productId);
    return item ? item.quantity : 0;
  };

  const totalItemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const subtotalKobo = items.reduce(
    (sum, item) => sum + item.product.priceKobo * item.quantity,
    0
  );

  const deliveryFeeKobo = deliveryZone ? deliveryZone.feeKobo : 0;
  const totalKobo = subtotalKobo + deliveryFeeKobo;

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        totalItemCount,
        subtotalKobo,
        deliveryZone,
        setDeliveryZone,
        deliveryFeeKobo,
        totalKobo,
        isCartOpen,
        setIsCartOpen,
        getItemQuantity,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
