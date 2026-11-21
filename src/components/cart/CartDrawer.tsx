import React, { useState } from 'react';
import { useCart } from '@/context/CartContext';
import { formatKoboToNaira } from '@/utils/formatters';
import { X, Plus, Minus, Trash2, ArrowRight, MessageSquare, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const CartDrawer: React.FC = () => {
  const navigate = useNavigate();
  const {
    items,
    updateQuantity,
    removeItem,
    clearCart,
    subtotalKobo,
    deliveryZone,
    deliveryFeeKobo,
    totalKobo,
    isCartOpen,
    setIsCartOpen,
  } = useCart();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  if (!isCartOpen) return null;

  // Handle WhatsApp Order Handoff
  const handleWhatsAppHandoff = () => {
    if (items.length === 0) return;

    const itemsSummary = items
      .map(
        (i) =>
          `• ${i.quantity}x ${i.product.name} (${formatKoboToNaira(
            i.product.priceKobo * i.quantity
          )})`
      )
      .join('\n');

    const message = `Hello Uloko Kitchen! 🍲\n\nI would like to place an order:\n\n${itemsSummary}\n\n*Subtotal:* ${formatKoboToNaira(
      subtotalKobo
    )}\n*Delivery Zone:* ${deliveryZone.name} (${formatKoboToNaira(
      deliveryFeeKobo
    )})\n*Total:* ${formatKoboToNaira(
      totalKobo
    )}\n*Payment:* Cash on Delivery\n\n*Name:* ${customerName || 'Guest'}\n*Phone:* ${
      customerPhone || 'Not provided'
    }\n*Address:* ${deliveryAddress || 'To be confirmed in chat'}\n*Note:* ${
      deliveryNotes || 'None'
    }\n\nPlease confirm availability and dispatch!`;

    const encoded = encodeURIComponent(message);
    const whatsappPhone = import.meta.env.VITE_WHATSAPP_PHONE || '2348000000000';
    window.open(`https://wa.me/${whatsappPhone}?text=${encoded}`, '_blank');
  };

  // Direct Website Order Placement (Guest Checkout)
  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (items.length === 0) {
      setErrorMessage('Your bag is empty.');
      return;
    }

    if (!customerName.trim() || !customerPhone.trim() || !deliveryAddress.trim()) {
      setErrorMessage('Please fill in your name, phone number, and delivery address.');
      return;
    }

    setIsSubmitting(true);

    try {
      // Generate standard Uloko non-sequential order number ULK-YYYYMMDD-XXXX
      const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      const generatedOrderNumber = `ULK-${todayStr}-${randomSuffix}`;

      // Simulate network dispatch / Supabase RPC insert
      await new Promise((res) => setTimeout(res, 800));

      const placedOrder = {
        orderNumber: generatedOrderNumber,
        customerName,
        customerPhone,
        deliveryAddress,
        deliveryZone: deliveryZone.name,
        subtotalKobo,
        deliveryFeeKobo,
        totalKobo,
        items,
        placedAt: new Date().toISOString(),
      };

      // Store recent order in session for the confirmation page
      sessionStorage.setItem('uloko_last_order', JSON.stringify(placedOrder));

      clearCart();
      setIsCartOpen(false);
      navigate(`/order-confirmed?ref=${generatedOrderNumber}`);
    } catch {
      setErrorMessage('Failed to place order. Please try again or use WhatsApp.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-brand-text-primary/40 backdrop-blur-sm transition-opacity"
        onClick={() => setIsCartOpen(false)}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <aside className="w-screen max-w-md bg-brand-bg-surface border-l border-brand-border-subtle shadow-drawer flex flex-col">
          
          {/* Header */}
          <div className="p-4 sm:p-5 border-b border-brand-border-subtle flex items-center justify-between bg-brand-bg-surface">
            <div>
              <h2 className="font-serif font-bold text-xl text-brand-text-primary">
                Your Delivery Bag
              </h2>
              <p className="text-xs text-brand-text-secondary mt-0.5">
                Dispatch to <span className="font-semibold text-brand-text-primary">{deliveryZone.name}</span>
              </p>
            </div>
            <button
              onClick={() => setIsCartOpen(false)}
              className="p-2 rounded-full hover:bg-brand-bg-elevated text-brand-text-secondary transition-colors"
              aria-label="Close cart"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-brand-text-secondary">
                <div className="w-16 h-16 rounded-full bg-brand-bg-elevated flex items-center justify-center mb-3">
                  <span className="text-2xl">🍲</span>
                </div>
                <p className="font-serif font-semibold text-lg text-brand-text-primary mb-1">
                  Your bag is empty
                </p>
                <p className="text-xs max-w-xs">
                  Explore our slow-simmered jollof and artisanal grills to add delicious food to your order.
                </p>
              </div>
            ) : (
              items.map(({ product, quantity }) => (
                <div
                  key={product.id}
                  className="p-3 rounded-card bg-brand-bg-elevated/40 border border-brand-border-subtle flex gap-3 items-center"
                >
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="w-16 h-16 object-cover rounded-brand border border-brand-border-subtle flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <h3 className="text-xs sm:text-sm font-bold text-brand-text-primary truncate">
                      {product.name}
                    </h3>
                    <p className="text-xs font-semibold text-brand-accent-primary tabular-numbers mt-0.5">
                      {formatKoboToNaira(product.priceKobo)}
                    </p>

                    {/* Stepper */}
                    <div className="flex items-center gap-2 mt-2">
                      <div className="flex items-center bg-brand-bg-surface border border-brand-border-subtle rounded-full px-1.5 py-0.5">
                        <button
                          onClick={() => updateQuantity(product.id, quantity - 1)}
                          className="p-1 text-brand-text-secondary hover:text-brand-text-primary"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-6 text-center text-xs font-bold tabular-numbers text-brand-text-primary">
                          {quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(product.id, quantity + 1)}
                          className="p-1 text-brand-text-secondary hover:text-brand-text-primary"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        onClick={() => removeItem(product.id)}
                        className="text-brand-text-secondary hover:text-red-700 p-1"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="text-right text-xs sm:text-sm font-bold text-brand-text-primary tabular-numbers">
                    {formatKoboToNaira(product.priceKobo * quantity)}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Delivery & Checkout Section */}
          {items.length > 0 && (
            <div className="p-4 sm:p-5 border-t border-brand-border-subtle bg-brand-bg-surface space-y-4">
              
              {/* Delivery Details Form */}
              <div className="space-y-2.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-brand-text-secondary">
                  Delivery Details (Cash on Delivery)
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Your Name *"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-brand bg-brand-bg-elevated/50 border border-brand-border-subtle focus:outline-none focus:border-brand-text-primary"
                  />
                  <input
                    type="tel"
                    required
                    placeholder="Phone (WhatsApp) *"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-brand bg-brand-bg-elevated/50 border border-brand-border-subtle focus:outline-none focus:border-brand-text-primary"
                  />
                </div>

                <input
                  type="text"
                  required
                  placeholder="Street Address, House/Apt No. *"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-brand bg-brand-bg-elevated/50 border border-brand-border-subtle focus:outline-none focus:border-brand-text-primary"
                />

                <input
                  type="text"
                  placeholder="Dispatch instructions (e.g., Gate code, call first)"
                  value={deliveryNotes}
                  onChange={(e) => setDeliveryNotes(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-brand bg-brand-bg-elevated/50 border border-brand-border-subtle focus:outline-none focus:border-brand-text-primary"
                />
              </div>

              {/* Price Calculation Summary */}
              <div className="p-3 rounded-brand bg-brand-bg-elevated/60 border border-brand-border-subtle space-y-1.5 text-xs">
                <div className="flex justify-between text-brand-text-secondary">
                  <span>Subtotal</span>
                  <span className="font-semibold text-brand-text-primary tabular-numbers">
                    {formatKoboToNaira(subtotalKobo)}
                  </span>
                </div>
                <div className="flex justify-between text-brand-text-secondary">
                  <span>Delivery ({deliveryZone.name})</span>
                  <span className="font-semibold text-brand-text-primary tabular-numbers">
                    {formatKoboToNaira(deliveryFeeKobo)}
                  </span>
                </div>
                <div className="pt-2 border-t border-brand-border-subtle flex justify-between text-sm font-bold text-brand-text-primary">
                  <span>Total Due</span>
                  <span className="tabular-numbers text-base font-serif">
                    {formatKoboToNaira(totalKobo)}
                  </span>
                </div>
              </div>

              {errorMessage && (
                <p className="text-xs text-red-700 font-medium">{errorMessage}</p>
              )}

              {/* Action Buttons */}
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handlePlaceOrder}
                  className="w-full py-3 px-4 rounded-brand bg-brand-text-primary hover:bg-black text-brand-bg-surface font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-transform active:scale-[0.99] disabled:opacity-50"
                >
                  {isSubmitting ? (
                    'Processing Order...'
                  ) : (
                    <>
                      <span>Place Delivery Order ({formatKoboToNaira(totalKobo)})</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleWhatsAppHandoff}
                  className="w-full py-2.5 px-4 rounded-brand bg-brand-bg-elevated hover:bg-brand-bg-surface border border-brand-border-subtle text-brand-text-primary font-medium text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageSquare className="w-4 h-4 text-brand-accent-primary" />
                  <span>Order via WhatsApp Handoff</span>
                </button>
              </div>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-brand-text-secondary">
                <CheckCircle2 className="w-3.5 h-3.5 text-brand-status-success" />
                <span>Cash payment collected upon delivery</span>
              </div>

            </div>
          )}

        </aside>
      </div>
    </div>
  );
};
