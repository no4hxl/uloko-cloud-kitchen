import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { UlokoLogo } from '@/components/common/UlokoLogo';
import { useCart } from '@/context/CartContext';
import { INITIAL_DELIVERY_ZONES } from '@/data/mockData';
import { formatTimeMinutes } from '@/utils/formatters';
import {
  MapPin,
  Clock,
  ShoppingBag,
  ChevronDown,
  LayoutDashboard,
  Store,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const location = useLocation();
  const { totalItemCount, deliveryZone, setDeliveryZone, setIsCartOpen } = useCart();
  const [zoneDropdownOpen, setZoneDropdownOpen] = useState(false);

  const isKitchenView = location.pathname.startsWith('/admin');

  return (
    <header className="sticky top-0 z-40 h-16 w-full bg-brand-bg-primary/95 backdrop-blur-md border-b border-brand-border-subtle">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
        
        {/* Left: Brand Identity */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <UlokoLogo size={34} className="transition-transform group-hover:scale-105" />
          <span className="font-serif font-bold text-2xl tracking-tight text-brand-text-primary">
            ULOKO
          </span>
          <span className="hidden sm:inline-block text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-brand-bg-elevated text-brand-accent-primary border border-brand-border-subtle">
            Cloud Kitchen
          </span>
        </Link>

        {/* Center: Delivery Zone & Live Prep Indicator (Customer View) */}
        {!isKitchenView && (
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Zone Selector */}
            <div className="relative">
              <button
                onClick={() => setZoneDropdownOpen(!zoneDropdownOpen)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand-bg-surface hover:bg-brand-bg-elevated border border-brand-border-subtle text-xs sm:text-sm font-medium text-brand-text-primary transition-colors"
                aria-expanded={zoneDropdownOpen}
                aria-label="Select delivery zone"
              >
                <MapPin className="w-3.5 h-3.5 text-brand-accent-primary flex-shrink-0" />
                <span className="max-w-[110px] sm:max-w-none truncate">{deliveryZone.name}</span>
                <ChevronDown className="w-3 h-3 text-brand-text-secondary" />
              </button>

              {zoneDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setZoneDropdownOpen(false)}
                  />
                  <div className="absolute left-0 mt-2 w-56 rounded-brand bg-brand-bg-surface border border-brand-border-subtle shadow-lg py-1 z-20">
                    <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-brand-text-secondary border-b border-brand-border-subtle">
                      Select Delivery Zone
                    </div>
                    {INITIAL_DELIVERY_ZONES.map((zone) => (
                      <button
                        key={zone.id}
                        onClick={() => {
                          setDeliveryZone(zone);
                          setZoneDropdownOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 text-xs sm:text-sm flex items-center justify-between hover:bg-brand-bg-elevated transition-colors ${
                          zone.id === deliveryZone.id
                            ? 'font-bold text-brand-text-primary bg-brand-bg-elevated/60'
                            : 'text-brand-text-secondary'
                        }`}
                      >
                        <span>{zone.name}</span>
                        <span className="text-[11px] tabular-numbers opacity-80">
                          {formatTimeMinutes(zone.estimatedMinMinutes, zone.estimatedMaxMinutes)}
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Live Prep Time Badge */}
            <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand-bg-elevated border border-brand-border-subtle text-xs font-medium text-brand-text-secondary">
              <Clock className="w-3.5 h-3.5 text-brand-accent-primary" />
              <span>Prep:</span>
              <span className="font-semibold text-brand-text-primary tabular-numbers">
                {formatTimeMinutes(deliveryZone.estimatedMinMinutes, deliveryZone.estimatedMaxMinutes)}
              </span>
            </div>
          </div>
        )}

        {/* Right: Switcher + Cart Trigger */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Mode Switcher */}
          {isKitchenView ? (
            <Link
              to="/"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand-bg-surface hover:bg-brand-bg-elevated border border-brand-border-subtle text-xs font-semibold text-brand-text-primary transition-colors"
            >
              <Store className="w-3.5 h-3.5 text-brand-accent-primary" />
              <span className="hidden sm:inline">Storefront</span>
            </Link>
          ) : (
            <Link
              to="/admin/dashboard"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand-bg-surface hover:bg-brand-bg-elevated border border-brand-border-subtle text-xs font-semibold text-brand-text-primary transition-colors"
            >
              <LayoutDashboard className="w-3.5 h-3.5 text-brand-accent-primary" />
              <span className="hidden sm:inline">Kitchen Manager</span>
            </Link>
          )}

          {/* Cart Button (Customer View) */}
          {!isKitchenView && (
            <button
              onClick={() => setIsCartOpen(true)}
              className="relative flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-text-primary hover:bg-black text-brand-bg-surface text-xs sm:text-sm font-semibold transition-all active:scale-95 shadow-sm"
              aria-label={`Cart with ${totalItemCount} items`}
            >
              <ShoppingBag className="w-4 h-4 text-brand-bg-surface" />
              <span className="hidden xs:inline">Bag</span>
              {totalItemCount > 0 && (
                <span className="flex items-center justify-center min-w-[20px] h-5 px-1 rounded-full bg-brand-accent-primary text-white text-[11px] font-bold tabular-numbers">
                  {totalItemCount}
                </span>
              )}
            </button>
          )}
        </div>

      </div>
    </header>
  );
};
