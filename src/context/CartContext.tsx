import React, { createContext, useContext, useState, useEffect } from 'react';
import { CartItem, Product } from '@/types';
import { DEFAULT_DELIVERY_FEE_KOBO, fetchDeliveryFeeKobo } from '@/services/settingsService';

// Standard flat delivery fee: ₦1,000 (100,000 kobo)
export { DEFAULT_DELIVERY_FEE_KOBO } from '@/services/settingsService';

interface CartContextType {
  items: CartItem[];
  addItem: (product: Product) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  totalItemCount: number;
  subtotalKobo: number;
  deliveryFeeKobo: number;
  totalKobo: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  getItemQuantity: (productId: string) => number;
}

const CART_STORAGE_KEY = 'uloko_cart_v1';

/**
 * Shopping cart context for the customer storefront.
 * Persists cart items in `localStorage`, fetches the configured flat delivery fee
 * from `settingsService`, and exposes helpers to add, remove, and total items.
 */
const CartContext = createContext<CartContextType | undefined>(undefined);

/** Provides cart state, totals, and drawer visibility controls to the app. */
export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [configuredDeliveryFeeKobo, setConfiguredDeliveryFeeKobo] = useState(DEFAULT_DELIVERY_FEE_KOBO);

  // Sync cart to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items]);

  useEffect(() => {
    fetchDeliveryFeeKobo().then(setConfiguredDeliveryFeeKobo);
  }, []);

  /** Adds one unit of an available product to the cart (or increments quantity if already present). */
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

  /** Removes a product completely from the cart by its ID. */
  const removeItem = (productId: string) => {
    setItems((prev) => prev.filter((item) => item.product.id !== productId));
  };

  /** Sets a specific quantity for a cart item; removes it if quantity is 0 or less. */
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

  /** Empties all items from the cart. */
  const clearCart = () => {
    setItems([]);
  };

  /** Returns the current cart quantity for a given product ID (0 if not in cart). */
  const getItemQuantity = (productId: string): number => {
    const item = items.find((i) => i.product.id === productId);
    return item ? item.quantity : 0;
  };

  const totalItemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const subtotalKobo = items.reduce(
    (sum, item) => sum + item.product.priceKobo * item.quantity,
    0
  );

  // Customer checkout is delivery-only. Keep the fee calculation centralized here.
  const deliveryFeeKobo = items.length > 0 ? configuredDeliveryFeeKobo : 0;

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

/** Hook to read cart items, totals, and cart actions. Must be used inside `CartProvider`. */
export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
