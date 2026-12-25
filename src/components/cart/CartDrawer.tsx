import React, { useState, useEffect } from 'react';
import { useCart } from '@/context/CartContext';
import { submitOrder } from '@/services/orderService';
import { formatKoboToNaira } from '@/utils/formatters';
import { DeliveryFeePaymentMethod } from '@/types';
import {
  X,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  ImageOff,
} from 'lucide-react';

export const CartDrawer: React.FC = () => {
  const {
    items,
    updateQuantity,
    removeItem,
    clearCart,
    subtotalKobo,
    deliveryFeeKobo,
    totalKobo,
    isCartOpen,
    setIsCartOpen,
  } = useCart();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [deliveryFeePaymentMethod, setDeliveryFeePaymentMethod] = useState<DeliveryFeePaymentMethod>('with_order');
  const [isWhatsAppSubmitting, setIsWhatsAppSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [orderIdempotencyKey, setOrderIdempotencyKey] = useState<string | null>(null);

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isCartOpen) {
        setIsCartOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCartOpen, setIsCartOpen]);

  if (!isCartOpen) return null;

  // Validate form before submission or WhatsApp handoff
  const validateForm = (): boolean => {
    setErrorMessage('');

    if (items.length === 0) {
      setErrorMessage('Your bag is currently empty.');
      return false;
    }

    if (!customerName.trim() || customerName.trim().length < 2) {
      setErrorMessage('Please enter your full name (at least 2 letters).');
      return false;
    }

    // Clean phone number check
    const cleanPhone = customerPhone.replace(/\s+/g, '');
    const phonePattern = /^(\+?234|0)[789][01]\d{8}$/;
    if (!phonePattern.test(cleanPhone) && cleanPhone.length < 10) {
      setErrorMessage('Please enter a valid phone number (e.g. 08012345678).');
      return false;
    }

    if (!customerEmail.trim() || !/^\S+@\S+\.\S+$/.test(customerEmail.trim())) {
      setErrorMessage('Please enter a valid email address.');
      return false;
    }

    if (!deliveryAddress.trim() || deliveryAddress.trim().length < 5) {
      setErrorMessage('Please enter a complete delivery address (street, house/apt number).');
      return false;
    }

    return true;
  };

  // Handle WhatsApp Order Handoff
  const handleWhatsAppHandoff = async () => {
    if (!validateForm()) return;

    setIsWhatsAppSubmitting(true);
    setErrorMessage('');

    const requestKey = orderIdempotencyKey || (
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `order-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
    );
    if (!orderIdempotencyKey) setOrderIdempotencyKey(requestKey);

    let orderNumber: string;
    let savedTotalKobo: number;
    try {
      const result = await submitOrder({
        idempotencyKey: requestKey,
        customerName,
        customerPhone,
        customerEmail,
        fulfilmentType: 'delivery',
        deliveryAddress,
        deliveryNotes,
        items,
        subtotalKobo,
        deliveryFeeKobo,
        totalKobo,
        orderSource: 'whatsapp',
        deliveryFeePaymentMethod,
      });
      orderNumber = result.orderNumber;
      savedTotalKobo = result.totalKobo || totalKobo;
    } catch (err: any) {
      setErrorMessage(err.message || 'Could not save the order. Please try again.');
      setIsWhatsAppSubmitting(false);
      return;
    }

    const itemsSummary = items
      .map(
        (i) =>
          `• ${i.quantity}x ${i.product.name} (${formatKoboToNaira(
            i.product.priceKobo * i.quantity
          )})`
      )
      .join('\n');

    const fulfilmentLabel = '*Fulfilment:* Doorstep Delivery';
    const destinationDetails = `*Delivery Address:* ${deliveryAddress}\n*Delivery Instructions:* ${deliveryNotes || 'None'}`;

      const paymentBreakdown = deliveryFeePaymentMethod === 'on_delivery'
        ? `*Amount to transfer now:* ${formatKoboToNaira(subtotalKobo)}\n*Delivery fee to rider:* ${formatKoboToNaira(deliveryFeeKobo)}`
        : `*Amount to transfer now:* ${formatKoboToNaira(savedTotalKobo)}`;
      const message = `Hello Uloko Kitchen! 🍲\n\nI would like to place an order:\n\n*Order Reference:* ${orderNumber}\n\n${itemsSummary}\n\n*Subtotal:* ${formatKoboToNaira(
      subtotalKobo
    )}\n${fulfilmentLabel}\n*Delivery Fee:* ${formatKoboToNaira(deliveryFeeKobo)}\n*Total Due:* ${formatKoboToNaira(
        savedTotalKobo
      )}\n${paymentBreakdown}\n*Payment Method:* Bank transfer via WhatsApp\n*Payment Instructions:* Please send your account details and transfer instructions here.\n\n*Customer Name:* ${customerName}\n*Email:* ${customerEmail}\n*Phone:* ${customerPhone}\n${destinationDetails}\n\nPlease confirm kitchen preparation, payment details, and timing!`;

    const encoded = encodeURIComponent(message);
    const whatsappPhone = import.meta.env.VITE_WHATSAPP_PHONE?.trim();
    if (!whatsappPhone) {
      setErrorMessage('WhatsApp ordering is not configured. Please contact Uloko directly.');
      setIsWhatsAppSubmitting(false);
      return;
    }
    window.open(`https://wa.me/${whatsappPhone}?text=${encoded}`, '_blank');
    setOrderIdempotencyKey(null);
    setIsWhatsAppSubmitting(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-brand-text-primary/40 backdrop-blur-sm transition-opacity"
        onClick={() => setIsCartOpen(false)}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-6 sm:pl-10">
        <aside className="w-screen max-w-md h-full max-h-[100dvh] bg-brand-bg-surface border-l border-brand-border-subtle shadow-drawer flex flex-col">
          
          {/* Header (pinned) */}
          <div className="flex-shrink-0 px-4 py-3.5 sm:px-5 sm:py-4 border-b border-brand-border-subtle flex items-center justify-between bg-brand-bg-surface">
            <div>
              <h2 id="cart-drawer-title" className="font-serif font-bold text-xl text-brand-text-primary">
                Your Bag
              </h2>
              <p className="text-xs text-brand-text-secondary mt-0.5">
                {items.length === 0
                  ? 'Ready for fresh orders'
                  : `${items.length} unique dish${items.length === 1 ? '' : 'es'}`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {items.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    clearCart();
                    setErrorMessage('');
                  }}
                  className="badge-danger inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-semibold border transition-colors"
                  aria-label="Clear all items from bag"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear all</span>
                </button>
              )}
              <button
                onClick={() => setIsCartOpen(false)}
                className="p-2 rounded-full hover:bg-brand-bg-elevated text-brand-text-secondary transition-colors"
                aria-label="Close cart"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Scrollable Body: Cart Items + Delivery Details + Price Breakdown */}
          <div className="flex-1 min-h-0 overflow-y-auto">
            {/* Cart Items List */}
            <div className={`p-4 sm:p-5 space-y-2.5 ${items.length === 0 ? 'h-full' : ''}`}>
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-brand-text-secondary">
                  <div className="w-16 h-16 rounded-full bg-brand-bg-elevated flex items-center justify-center mb-3">
                    <span className="text-2xl">🍲</span>
                  </div>
                  <p className="font-serif font-semibold text-lg text-brand-text-primary mb-1">
                    Your bag is empty
                  </p>
                  <p className="text-xs max-w-xs">
                    Explore our slow-simmered jollof and artisanal wood-fired grills to add hot food to your order.
                  </p>
                </div>
              ) : (
                items.map(({ product, quantity }) => (
                  <div
                    key={product.id}
                    className="p-2.5 sm:p-3 rounded-card bg-brand-bg-elevated/40 border border-brand-border-subtle flex gap-3 items-center"
                  >
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-14 h-14 object-cover rounded-brand border border-brand-border-subtle flex-shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-brand bg-brand-bg-surface border border-brand-border-subtle flex-shrink-0 flex items-center justify-center text-brand-text-secondary/60">
                        <ImageOff className="w-5 h-5" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h3 className="text-xs sm:text-sm font-bold text-brand-text-primary truncate">
                        {product.name}
                      </h3>
                      <p className="text-xs font-semibold text-brand-accent-primary tabular-numbers mt-0.5">
                        {formatKoboToNaira(product.priceKobo)}
                      </p>

                      {/* Stepper */}
                      <div className="flex items-center gap-2 mt-1.5">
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
                          type="button"
                          onClick={() => removeItem(product.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-medium text-brand-text-secondary hover:text-[var(--danger-text)] hover:bg-[var(--danger-bg)] transition-colors"
                          aria-label={`Remove ${product.name} from bag`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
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

            {/* Fulfillment & Customer Details (scrolls smoothly with items) */}
            {items.length > 0 && (
              <div className="px-4 pb-4 sm:px-5 sm:pb-5 pt-3 border-t border-brand-border-subtle space-y-3">
                {/* Customer Details Form */}
                <div className="space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-brand-text-secondary">
                    Delivery Details (Cash upon delivery)
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Your Name *"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full text-xs px-3 py-1.5 rounded-brand bg-brand-bg-elevated/50 border border-brand-border-subtle focus:outline-none focus:border-brand-text-primary"
                    />
                    <input
                      type="tel"
                      required
                      placeholder="Phone (WhatsApp) *"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full text-xs px-3 py-1.5 rounded-brand bg-brand-bg-elevated/50 border border-brand-border-subtle focus:outline-none focus:border-brand-text-primary"
                    />
                  </div>

                  <input
                    type="email"
                    required
                    placeholder="Email Address *"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full text-xs px-3 py-1.5 rounded-brand bg-brand-bg-elevated/50 border border-brand-border-subtle focus:outline-none focus:border-brand-text-primary"
                  />

                  <input
                        type="text"
                        required
                        placeholder="Street Address, House/Apt No. *"
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        className="w-full text-xs px-3 py-1.5 rounded-brand bg-brand-bg-elevated/50 border border-brand-border-subtle focus:outline-none focus:border-brand-text-primary"
                  />

                  <input
                        type="text"
                        placeholder="Dispatch instructions (e.g. Gate code, call first)"
                        value={deliveryNotes}
                        onChange={(e) => setDeliveryNotes(e.target.value)}
                        className="w-full text-xs px-3 py-1.5 rounded-brand bg-brand-bg-elevated/50 border border-brand-border-subtle focus:outline-none focus:border-brand-text-primary"
                  />

                  <div className="p-2.5 rounded-brand bg-brand-bg-elevated/50 border border-brand-border-subtle space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-text-secondary">
                      Delivery fee payment
                    </p>
                    <label className="flex items-start gap-2 text-xs text-brand-text-primary cursor-pointer">
                      <input
                        type="radio"
                        name="deliveryFeePaymentMethod"
                        checked={deliveryFeePaymentMethod === 'with_order'}
                        onChange={() => setDeliveryFeePaymentMethod('with_order')}
                        className="mt-0.5 accent-brand-text-primary"
                      />
                      <span>Include delivery fee in the bank transfer now</span>
                    </label>
                    {deliveryFeeKobo > 0 && (
                      <label className="flex items-start gap-2 text-xs text-brand-text-primary cursor-pointer">
                        <input
                          type="radio"
                          name="deliveryFeePaymentMethod"
                          checked={deliveryFeePaymentMethod === 'on_delivery'}
                          onChange={() => setDeliveryFeePaymentMethod('on_delivery')}
                          className="mt-0.5 accent-brand-text-primary"
                        />
                        <span>Pay the delivery fee to the rider on delivery</span>
                      </label>
                    )}
                  </div>
                </div>

                {/* Price Calculation Summary */}
                <div className="p-2.5 rounded-brand bg-brand-bg-elevated/60 border border-brand-border-subtle space-y-1 text-xs">
                  <div className="flex justify-between text-brand-text-secondary">
                    <span>Subtotal</span>
                    <span className="font-semibold text-brand-text-primary tabular-numbers">
                      {formatKoboToNaira(subtotalKobo)}
                    </span>
                  </div>
                  <div className="flex justify-between text-brand-text-secondary">
                    <span>Delivery fee</span>
                    <span className="font-semibold text-brand-text-primary tabular-numbers">
                      {formatKoboToNaira(deliveryFeeKobo)}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Compact Pinned Action Footer */}
          {items.length > 0 && (
            <div className="flex-shrink-0 px-4 py-3 sm:px-5 sm:py-3.5 border-t border-brand-border-subtle bg-brand-bg-surface space-y-2">
              <div className="flex items-center justify-between text-sm font-bold text-brand-text-primary">
                <span>Total Due</span>
                <span className="tabular-numbers text-base font-serif">
                  {formatKoboToNaira(totalKobo)}
                </span>
              </div>

              {errorMessage && (
                <div className="alert-danger p-2 rounded-brand border flex items-center gap-2 text-xs font-medium">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <button
                type="button"
                disabled
                className="w-full py-2.5 px-4 rounded-brand bg-brand-text-primary text-brand-bg-surface font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 opacity-50 cursor-not-allowed"
                title="Paystack integration coming soon"
              >
                <span>Pay with Paystack ({formatKoboToNaira(totalKobo)})</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={isWhatsAppSubmitting}
                  onClick={handleWhatsAppHandoff}
                  className="flex-1 py-2 px-3 rounded-brand bg-brand-bg-elevated hover:bg-brand-bg-primary/50 border border-brand-border-subtle text-brand-text-primary font-medium text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-wait"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-brand-accent-primary" />
                  <span>{isWhatsAppSubmitting ? 'Preparing order...' : 'Pay on WhatsApp'}</span>
                </button>
                <div className="hidden sm:flex items-center gap-1 text-[11px] text-brand-text-secondary whitespace-nowrap">
                  <CheckCircle2 className="w-3.5 h-3.5 text-brand-status-success" />
                  <span>Transfer details via WhatsApp</span>
                </div>
              </div>
            </div>
          )}

        </aside>
      </div>
    </div>
  );
};
