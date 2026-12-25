import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { formatKoboToNaira } from '@/utils/formatters';
import { CheckCircle2, Clock, Phone, ArrowLeft, Bike, MessageSquare } from 'lucide-react';

/**
 * Customer order confirmation page (`/order-confirmed`).
 * Reads the most recent order summary from `sessionStorage`, displays the order
 * reference number and meal total, and offers a WhatsApp link for order changes.
 */
export const OrderConfirmationPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const orderRef = searchParams.get('ref') || 'ULK-ORDER';
  const whatsappPhone = import.meta.env.VITE_WHATSAPP_PHONE?.trim();
  const supportMessage = encodeURIComponent(
    `Hello Uloko Kitchen, I have a question or need to make a change to order ${orderRef}.`
  );

  const [savedOrder, setSavedOrder] = useState<any>(null);

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem('uloko_last_order');
      if (stored) {
        setSavedOrder(JSON.parse(stored));
      }
    } catch {
      // ignore
    }
  }, []);

  return (
    <div className="min-h-[80vh] py-12 px-4 sm:px-6 flex items-center justify-center">
      <div className="max-w-xl w-full bg-brand-bg-surface rounded-card border border-brand-border-subtle p-6 sm:p-8 shadow-subtle space-y-6">
        
        {/* Success Header */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-full bg-brand-status-success/10 text-brand-status-success mx-auto flex items-center justify-center mb-2">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <span className="text-xs font-semibold uppercase tracking-wider text-brand-accent-primary">
            Order Dispatched to Kitchen
          </span>
          <h1 className="font-serif font-bold text-2xl sm:text-3xl text-brand-text-primary">
            Thank you for your order!
          </h1>
          <p className="text-xs sm:text-sm text-brand-text-secondary">
            Your dishes are being prepared fresh in our Lagos kitchen and will be dispatched warm to your address.
          </p>
        </div>

        {/* Order Reference Box */}
        <div className="p-4 rounded-brand bg-brand-bg-elevated border border-brand-border-subtle flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold uppercase text-brand-text-secondary">
              Order Reference
            </span>
            <p className="font-sans font-bold text-base text-brand-text-primary tracking-wide">
              {orderRef}
            </p>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-bg-surface border border-brand-border-subtle text-xs font-semibold text-brand-status-warning">
            <Clock className="w-3.5 h-3.5" />
            <span>Prep & Dispatch: 25–35 mins</span>
          </div>
        </div>

        {/* Saved Order Details */}
        {savedOrder && (
          <div className="space-y-4 text-xs">
            <div className="border-t border-b border-brand-border-subtle py-3 space-y-2">
              <div className="flex items-center gap-2 text-brand-text-primary font-medium">
                <Bike className="w-4 h-4 text-brand-accent-primary flex-shrink-0" />
                <span>
                  Deliver to: {savedOrder.deliveryAddress}
                </span>
              </div>
              <div className="flex items-center gap-2 text-brand-text-secondary">
                <Phone className="w-4 h-4 text-brand-accent-primary flex-shrink-0" />
                <span>{savedOrder.customerName} • {savedOrder.customerPhone}</span>
              </div>
            </div>

            {/* Items summary */}
            <div className="space-y-1.5">
              <div className="font-semibold uppercase text-[11px] text-brand-text-secondary">
                Dishes in this order:
              </div>
              {savedOrder.items?.map((item: any, idx: number) => (
                <div key={idx} className="flex justify-between text-brand-text-primary">
                  <span>{item.quantity}x {item.product.name}</span>
                  <span className="tabular-numbers font-semibold">
                    {formatKoboToNaira(item.product.priceKobo * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Total Due */}
            <div className="pt-2 border-t border-brand-border-subtle flex justify-between text-sm font-bold text-brand-text-primary">
              <span>Amount to transfer now</span>
              <span className="tabular-numbers font-serif text-base">
                {formatKoboToNaira(savedOrder.totalKobo)}
              </span>
            </div>
            <p className="text-[11px] text-brand-text-secondary text-right">
              Delivery fee will be confirmed with you on WhatsApp before dispatch.
            </p>
            <p className="text-[11px] font-semibold text-brand-status-warning text-right">
              Payment confirms the order. No payment on delivery.
            </p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="pt-2 space-y-2">
          <Link
            to="/"
            className="w-full py-3 px-4 rounded-brand bg-brand-text-primary hover:opacity-90 text-brand-bg-surface font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Storefront</span>
          </Link>
          {whatsappPhone && <a
            href={`https://wa.me/${whatsappPhone}?text=${supportMessage}`}
            target="_blank"
            rel="noreferrer"
            className="w-full py-3 px-4 rounded-brand bg-brand-bg-elevated hover:bg-brand-bg-primary/50 border border-brand-border-subtle text-brand-text-primary font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
          >
            <MessageSquare className="w-4 h-4 text-brand-accent-primary" />
            <span>Any changes? Reach us on WhatsApp</span>
          </a>}
        </div>

      </div>
    </div>
  );
};
