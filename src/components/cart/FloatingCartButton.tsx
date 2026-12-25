import React from 'react';
import { useLocation } from 'react-router-dom';
import { useCart } from '@/context/CartContext';
import { formatKoboToNaira } from '@/utils/formatters';
import { ShoppingBag } from 'lucide-react';

/**
 * Persistent bottom-right floating bag button for the customer storefront.
 * Displays item count and subtotal, and opens the slide-out `CartDrawer`.
 * Hidden automatically on `/admin/*` routes.
 */
export const FloatingCartButton: React.FC = () => {
  const location = useLocation();
  const { totalItemCount, subtotalKobo, setIsCartOpen } = useCart();

  // Hide on admin/kitchen view
  if (location.pathname.startsWith('/admin')) {
    return null;
  }

  return (
    <div className="fixed bottom-5 right-5 sm:bottom-7 sm:right-7 z-40">
      <button
        onClick={() => setIsCartOpen(true)}
        className="flex items-center gap-2.5 sm:gap-3 px-4 sm:px-5 py-3 rounded-full bg-brand-text-primary hover:opacity-90 text-brand-bg-surface shadow-2xl border border-brand-accent-primary/40 transition-all duration-200 active:scale-95 group focus:outline-none focus:ring-2 focus:ring-brand-accent-primary focus:ring-offset-2 focus:ring-offset-brand-bg-primary"
        aria-label={`Open bag with ${totalItemCount} items`}
      >
        <div className="relative">
          <ShoppingBag className="w-5 h-5 text-brand-bg-surface group-hover:scale-110 transition-transform" />
          {totalItemCount > 0 && (
            <span className="absolute -top-2 -right-2 flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-brand-accent-primary text-brand-bg-surface text-[10px] font-bold tabular-numbers border-2 border-brand-text-primary">
              {totalItemCount}
            </span>
          )}
        </div>

        <span className="font-semibold text-xs sm:text-sm tracking-wide">
          {totalItemCount === 0 ? 'Bag' : `${totalItemCount} item${totalItemCount === 1 ? '' : 's'}`}
        </span>

        {totalItemCount > 0 && (
          <span className="pl-2.5 border-l border-brand-border-subtle/50 text-xs sm:text-sm font-bold tabular-numbers text-brand-bg-surface">
            {formatKoboToNaira(subtotalKobo)}
          </span>
        )}
      </button>
    </div>
  );
};
