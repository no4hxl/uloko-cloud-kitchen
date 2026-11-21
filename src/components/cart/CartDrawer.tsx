import React, { useState, useEffect } from 'react';
import { useCart } from '@/context/CartContext';
import { submitOrder } from '@/services/orderService';
import { formatKoboToNaira } from '@/utils/formatters';
import {
  X,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  MessageSquare,
  CheckCircle2,
  Bike,
  Store,
  MapPin,
  Clock,
  AlertCircle,
  ImageOff,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const CartDrawer: React.FC = () => {
  const navigate = useNavigate();
  const {
    items,
    updateQuantity,
    removeItem,
    clearCart,
    subtotalKobo,
    fulfilmentType,
    setFulfilmentType,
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

    if (fulfilmentType === 'delivery') {
      if (!deliveryAddress.trim() || deliveryAddress.trim().length < 5) {
        setErrorMessage('Please enter a complete delivery address (street, house/apt number).');
        return false;
      }
    }

    return true;
  };

  // Handle WhatsApp Order Handoff
  const handleWhatsAppHandoff = () => {
    if (!validateForm()) return;

    const itemsSummary = items
      .map(
        (i) =>
          `• ${i.quantity}x ${i.product.name} (${formatKoboToNaira(
            i.product.priceKobo * i.quantity
          )})`
      )
      .join('\n');

    const fulfilmentLabel =
      fulfilmentType === 'delivery'
        ? `*Fulfilment:* Doorstep Delivery (${formatKoboToNaira(deliveryFeeKobo)})`
        : `*Fulfilment:* Kitchen Pickup (Free)`;

    const destinationDetails =
      fulfilmentType === 'delivery'
        ? `*Delivery Address:* ${deliveryAddress}\n*Delivery Instructions:* ${deliveryNotes || 'None'}`
        : `*Pickup Location:* Uloko Central Cloud Kitchen Station, Abuja`;

    const message = `Hello Uloko Kitchen! 🍲\n\nI would like to place an order:\n\n${itemsSummary}\n\n*Subtotal:* ${formatKoboToNaira(
      subtotalKobo
    )}\n${fulfilmentLabel}\n*Total Due:* ${formatKoboToNaira(
      totalKobo
    )}\n*Payment Method:* Cash upon ${fulfilmentType === 'delivery' ? 'delivery' : 'pickup'}\n\n*Customer Name:* ${customerName}\n*Phone:* ${customerPhone}\n${destinationDetails}\n\nPlease confirm kitchen preparation and timing!`;

    const encoded = encodeURIComponent(message);
    const whatsappPhone = import.meta.env.VITE_WHATSAPP_PHONE || '2348000000000';
    window.open(`https://wa.me/${whatsappPhone}?text=${encoded}`, '_blank');
  };

  // Direct Website Order Placement (Guest Checkout)
  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);

    try {
      const result = await submitOrder({
        customerName,
        customerPhone,
        fulfilmentType,
        deliveryAddress:
          fulfilmentType === 'delivery'
            ? deliveryAddress
            : 'Uloko Central Cloud Kitchen Station (Pickup)',
        deliveryNotes,
        items,
        subtotalKobo,
        deliveryFeeKobo,
        totalKobo,
      });

      const placedOrder = {
        orderNumber: result.orderNumber,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        fulfilmentType,
        deliveryAddress:
          fulfilmentType === 'delivery'
            ? deliveryAddress.trim()
            : 'Uloko Central Cloud Kitchen Station (Pickup)',
        deliveryNotes: deliveryNotes.trim() || undefined,
        subtotalKobo,
        deliveryFeeKobo,
        totalKobo: result.totalKobo || totalKobo,
        items,
        placedAt: new Date().toISOString(),
      };

      // Store recent order in session for the confirmation page
      sessionStorage.setItem('uloko_last_order', JSON.stringify(placedOrder));

      clearCart();
      setIsCartOpen(false);
      navigate(`/order-confirmed?ref=${result.orderNumber}`);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to place order. Please try again or use WhatsApp.');
    } finally {
      setIsSubmitting(false);
    }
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
        <aside className="w-screen max-w-md bg-brand-bg-surface border-l border-brand-border-subtle shadow-drawer flex flex-col">
          
          {/* Header */}
          <div className="p-4 sm:p-5 border-b border-brand-border-subtle flex items-center justify-between bg-brand-bg-surface">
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
                  Explore our slow-simmered jollof and artisanal wood-fired grills to add hot food to your order.
                </p>
              </div>
            ) : (
              items.map(({ product, quantity }) => (
                <div
                  key={product.id}
                  className="p-3 rounded-card bg-brand-bg-elevated/40 border border-brand-border-subtle flex gap-3 items-center"
                >
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="w-16 h-16 object-cover rounded-brand border border-brand-border-subtle flex-shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-brand bg-brand-bg-surface border border-brand-border-subtle flex-shrink-0 flex items-center justify-center text-brand-text-secondary/60">
                      <ImageOff className="w-6 h-6" />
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

          {/* Fulfillment & Checkout Form Section */}
          {items.length > 0 && (
            <div className="p-4 sm:p-5 border-t border-brand-border-subtle bg-brand-bg-surface space-y-4">
              
              {/* Fulfilment Switcher (Delivery vs Pickup) */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-brand-text-secondary">
                  Choose Fulfilment
                </div>
                <div className="grid grid-cols-2 gap-2 p-1 rounded-brand bg-brand-bg-elevated border border-brand-border-subtle">
                  <button
                    type="button"
                    onClick={() => setFulfilmentType('delivery')}
                    className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                      fulfilmentType === 'delivery'
                        ? 'bg-brand-text-primary text-brand-bg-surface shadow-sm'
                        : 'text-brand-text-secondary hover:text-brand-text-primary'
                    }`}
                  >
                    <Bike className="w-4 h-4" />
                    <span>Delivery (₦1,000)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFulfilmentType('pickup')}
                    className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                      fulfilmentType === 'pickup'
                        ? 'bg-brand-text-primary text-brand-bg-surface shadow-sm'
                        : 'text-brand-text-secondary hover:text-brand-text-primary'
                    }`}
                  >
                    <Store className="w-4 h-4" />
                    <span>Pickup (Free)</span>
                  </button>
                </div>
              </div>

              {/* Delivery / Pickup Info Notice */}
              {fulfilmentType === 'pickup' ? (
                <div className="p-3 rounded-brand bg-brand-bg-elevated/70 border border-brand-border-subtle space-y-1 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-brand-text-primary">
                    <MapPin className="w-3.5 h-3.5 text-brand-accent-primary" />
                    <span>Pickup Station Location</span>
                  </div>
                  <p className="text-[11px] text-brand-text-secondary leading-relaxed">
                    Uloko Central Cloud Kitchen Station, Plot 1084 Joseph Gomwalk Way, Abuja.
                  </p>
                  <div className="flex items-center gap-1 text-[11px] text-brand-status-warning font-semibold pt-0.5">
                    <Clock className="w-3 h-3" />
                    <span>Packed & ready for pickup in ~20 mins</span>
                  </div>
                </div>
              ) : null}

              {/* Customer Details Form */}
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-brand-text-secondary">
                  Customer Information (Cash upon {fulfilmentType === 'delivery' ? 'delivery' : 'pickup'})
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

                {/* Address inputs only shown if Delivery is selected */}
                {fulfilmentType === 'delivery' && (
                  <>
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
                      placeholder="Dispatch instructions (e.g. Gate code, call first)"
                      value={deliveryNotes}
                      onChange={(e) => setDeliveryNotes(e.target.value)}
                      className="w-full text-xs px-3 py-2 rounded-brand bg-brand-bg-elevated/50 border border-brand-border-subtle focus:outline-none focus:border-brand-text-primary"
                    />
                  </>
                )}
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
                  <span>Fulfilment ({fulfilmentType === 'delivery' ? 'Delivery' : 'Pickup'})</span>
                  <span className="font-semibold text-brand-text-primary tabular-numbers">
                    {fulfilmentType === 'delivery'
                      ? formatKoboToNaira(deliveryFeeKobo)
                      : 'Free'}
                  </span>
                </div>
                <div className="pt-2 border-t border-brand-border-subtle flex justify-between text-sm font-bold text-brand-text-primary">
                  <span>Total Due</span>
                  <span className="tabular-numbers text-base font-serif">
                    {formatKoboToNaira(totalKobo)}
                  </span>
                </div>
              </div>

              {/* Inline Error Message */}
              {errorMessage && (
                <div className="p-2.5 rounded-brand bg-red-50 border border-red-200 flex items-center gap-2 text-xs text-red-800 font-medium">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-700" />
                  <span>{errorMessage}</span>
                </div>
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
                      <span>
                        Place {fulfilmentType === 'delivery' ? 'Delivery' : 'Pickup'} Order ({formatKoboToNaira(totalKobo)})
                      </span>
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
                <span>Cash payment collected upon {fulfilmentType === 'delivery' ? 'delivery' : 'pickup'}</span>
              </div>

            </div>
          )}

        </aside>
      </div>
    </div>
  );
};
