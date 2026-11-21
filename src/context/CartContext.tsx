import React, { createContext, useContext, useState, useEffect } from 'react';
import { CartItem, Product, FulfilmentType } from '@/types';

// Standard flat delivery fee: ₦1,000 (100,000 kobo)
export const DEFAULT_DELIVERY_FEE_KOBO = 100000;

interface CartContextType {
  items: CartItem[];
  addItem: (product: Product) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  totalItemCount: number;
  subtotalKobo: number;
  fulfilmentType: FulfilmentType;
  setFulfilmentType: (type: FulfilmentType) => void;
  deliveryFeeKobo: number;
  totalKobo: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  getItemQuantity: (productId: string) => number;
}

const CART_STORAGE_KEY = 'uloko_cart_v1';
const FULFILMENT_STORAGE_KEY = 'uloko_fulfilment_v1';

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

  const [fulfilmentType, setFulfilmentTypeState] = useState<FulfilmentType>(() => {
    try {
      const saved = localStorage.getItem(FULFILMENT_STORAGE_KEY);
      if (saved === 'pickup' || saved === 'delivery') return saved;
    } catch {
      // ignore
    }
    return 'delivery';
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

  const setFulfilmentType = (type: FulfilmentType) => {
    setFulfilmentTypeState(type);
    try {
      localStorage.setItem(FULFILMENT_STORAGE_KEY, type);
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

  // Delivery fee is waived if Pickup is selected
  const deliveryFeeKobo =
    fulfilmentType === 'delivery' && items.length > 0 ? DEFAULT_DELIVERY_FEE_KOBO : 0;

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
        fulfilmentType,
        setFulfilmentType,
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
