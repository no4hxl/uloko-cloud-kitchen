import React, { useState } from 'react';
import { Product, FulfilmentType, OrderSource, CartItem } from '@/types';
import { submitOrder } from '@/services/orderService';
import { formatKoboToNaira } from '@/utils/formatters';
import { X, Plus, Minus, Check, MessageSquare, PhoneCall, AlertCircle } from 'lucide-react';

interface ManualOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  onOrderCreated: () => void;
}

export const ManualOrderModal: React.FC<ManualOrderModalProps> = ({
  isOpen,
  onClose,
  products,
  onOrderCreated,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderSource, setOrderSource] = useState<OrderSource>('whatsapp');
  const [fulfilmentType, setFulfilmentType] = useState<FulfilmentType>('delivery');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  if (!isOpen) return null;

  const setItemQty = (prodId: string, delta: number) => {
    setQuantities((prev) => {
      const cur = prev[prodId] || 0;
      const next = Math.max(0, cur + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[prodId];
        return copy;
      }
      return { ...prev, [prodId]: next };
    });
  };

  // Compute live subtotal
  const selectedItems: CartItem[] = Object.entries(quantities)
    .map(([id, qty]) => {
      const p = products.find((prod) => prod.id === id);
      return p ? { product: p, quantity: qty } : null;
    })
    .filter(Boolean) as CartItem[];

  const subtotalKobo = selectedItems.reduce(
    (sum, it) => sum + it.product.priceKobo * it.quantity,
    0
  );

  const deliveryFeeKobo = fulfilmentType === 'delivery' && selectedItems.length > 0 ? 100000 : 0;
  const totalKobo = subtotalKobo + deliveryFeeKobo;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (selectedItems.length === 0) {
      setErrorMessage('Please select at least one dish for this order.');
      return;
    }

    if (!customerName.trim() || customerName.trim().length < 2) {
      setErrorMessage('Please enter customer full name.');
      return;
    }

    if (!customerPhone.trim() || customerPhone.trim().length < 10) {
      setErrorMessage('Please enter a valid phone number.');
      return;
    }

    if (fulfilmentType === 'delivery' && (!deliveryAddress.trim() || deliveryAddress.trim().length < 5)) {
      setErrorMessage('Please enter complete delivery address.');
      return;
    }

    setIsSubmitting(true);

    try {
      await submitOrder({
        customerName,
        customerPhone,
        fulfilmentType,
        deliveryAddress: fulfilmentType === 'delivery' ? deliveryAddress : 'Uloko Central Kitchen (Pickup)',
        deliveryNotes,
        items: selectedItems,
        subtotalKobo,
        deliveryFeeKobo,
        totalKobo,
        orderSource,
      });

      // Reset form
      setCustomerName('');
      setCustomerPhone('');
      setDeliveryAddress('');
      setDeliveryNotes('');
      setQuantities({});
      onOrderCreated();
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to record manual order.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-brand-text-primary/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-brand-bg-surface rounded-card border border-brand-border-subtle shadow-2xl p-6 sm:p-7 space-y-6">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-brand-border-subtle pb-4">
          <div>
            <h2 className="font-serif font-bold text-xl text-brand-text-primary">
              Log Offline / WhatsApp Order
            </h2>
            <p className="text-xs text-brand-text-secondary mt-0.5">
              Enter customer order received outside the website so kitchen dispatch stays synchronized.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-brand-bg-elevated text-brand-text-secondary transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          
          {/* Order Channel & Fulfilment Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* Source */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-brand-text-primary">
                Order Origin
              </label>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-brand bg-brand-bg-elevated border border-brand-border-subtle">
                <button
                  type="button"
                  onClick={() => setOrderSource('whatsapp')}
                  className={`flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-md text-xs font-semibold transition-all ${
                    orderSource === 'whatsapp'
                      ? 'bg-brand-text-primary text-brand-bg-surface'
                      : 'text-brand-text-secondary hover:text-brand-text-primary'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOrderSource('phone')}
                  className={`flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-md text-xs font-semibold transition-all ${
                    orderSource === 'phone'
                      ? 'bg-brand-text-primary text-brand-bg-surface'
                      : 'text-brand-text-secondary hover:text-brand-text-primary'
                  }`}
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>Phone Call</span>
                </button>
              </div>
            </div>

            {/* Fulfilment */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-brand-text-primary">
                Fulfilment Mode
              </label>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-brand bg-brand-bg-elevated border border-brand-border-subtle">
                <button
                  type="button"
                  onClick={() => setFulfilmentType('delivery')}
                  className={`py-1.5 px-3 rounded-md text-xs font-semibold transition-all ${
                    fulfilmentType === 'delivery'
                      ? 'bg-brand-text-primary text-brand-bg-surface'
                      : 'text-brand-text-secondary hover:text-brand-text-primary'
                  }`}
                >
                  Doorstep Delivery
                </button>
                <button
                  type="button"
                  onClick={() => setFulfilmentType('pickup')}
                  className={`py-1.5 px-3 rounded-md text-xs font-semibold transition-all ${
                    fulfilmentType === 'pickup'
                      ? 'bg-brand-text-primary text-brand-bg-surface'
                      : 'text-brand-text-secondary hover:text-brand-text-primary'
                  }`}
                >
                  Kitchen Pickup
                </button>
              </div>
            </div>

          </div>

          {/* Customer Info */}
          <div className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Customer Name *"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-brand bg-brand-bg-elevated/50 border border-brand-border-subtle focus:outline-none focus:border-brand-text-primary"
              />
              <input
                type="tel"
                required
                placeholder="Phone Number *"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-brand bg-brand-bg-elevated/50 border border-brand-border-subtle focus:outline-none focus:border-brand-text-primary"
              />
            </div>

            {fulfilmentType === 'delivery' && (
              <input
                type="text"
                required
                placeholder="Delivery Address *"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-brand bg-brand-bg-elevated/50 border border-brand-border-subtle focus:outline-none focus:border-brand-text-primary"
              />
            )}

            <input
              type="text"
              placeholder="Special kitchen/delivery instructions (optional)"
              value={deliveryNotes}
              onChange={(e) => setDeliveryNotes(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-brand bg-brand-bg-elevated/50 border border-brand-border-subtle focus:outline-none focus:border-brand-text-primary"
            />
          </div>

          {/* Dish Selection Checklist */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-brand-text-primary">
                Select Dishes ({selectedItems.length} items)
              </label>
              <span className="text-[11px] text-brand-text-secondary">
                {products.length} menu items available
              </span>
            </div>

            <div className="max-h-48 overflow-y-auto divide-y divide-brand-border-subtle/60 border border-brand-border-subtle rounded-brand bg-brand-bg-elevated/30 p-2">
              {products.map((product) => {
                const qty = quantities[product.id] || 0;
                return (
                  <div key={product.id} className="py-2 px-1 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold text-brand-text-primary">{product.name}</div>
                      <div className="text-[11px] text-brand-accent-primary font-bold tabular-numbers">
                        {formatKoboToNaira(product.priceKobo)}
                      </div>
                    </div>

                    <div className="flex items-center bg-brand-bg-surface border border-brand-border-subtle rounded-full px-1.5 py-0.5">
                      <button
                        type="button"
                        onClick={() => setItemQty(product.id, -1)}
                        className="p-1 hover:text-brand-text-primary text-brand-text-secondary"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-6 text-center text-xs font-bold tabular-numbers">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => setItemQty(product.id, 1)}
                        className="p-1 hover:text-brand-text-primary text-brand-text-secondary"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Pricing Totals */}
          <div className="p-3 rounded-brand bg-brand-bg-elevated/70 border border-brand-border-subtle flex items-center justify-between text-xs font-semibold">
            <div className="space-y-0.5">
              <span className="text-brand-text-secondary">Subtotal: {formatKoboToNaira(subtotalKobo)}</span>
              {fulfilmentType === 'delivery' && (
                <span className="text-brand-text-secondary block text-[11px]">
                  Delivery Fee: {formatKoboToNaira(deliveryFeeKobo)}
                </span>
              )}
            </div>
            <div className="text-right">
              <span className="text-xs uppercase text-brand-text-secondary block">Total Due:</span>
              <span className="text-base font-serif font-bold text-brand-text-primary tabular-numbers">
                {formatKoboToNaira(totalKobo)}
              </span>
            </div>
          </div>

          {errorMessage && (
            <div className="p-2.5 rounded-brand bg-red-50 border border-red-200 flex items-center gap-2 text-xs text-red-800 font-medium">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-700" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Submit Action */}
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="py-2 px-4 rounded-brand border border-brand-border-subtle text-xs font-semibold text-brand-text-secondary hover:text-brand-text-primary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || selectedItems.length === 0}
              className="py-2.5 px-5 rounded-brand bg-brand-text-primary hover:bg-black text-brand-bg-surface text-xs font-semibold disabled:opacity-50 transition-all flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>{isSubmitting ? 'Logging Ticket...' : 'Add to Kitchen Queue'}</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
