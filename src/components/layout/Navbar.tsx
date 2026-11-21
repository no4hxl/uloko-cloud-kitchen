import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { UlokoLogo } from '@/components/common/UlokoLogo';
import {
  Clock,
  LayoutDashboard,
  Store,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const location = useLocation();
  const isKitchenView = location.pathname.startsWith('/admin');

  return (
    <header className="sticky top-0 z-40 h-16 w-full bg-brand-bg-primary/95 backdrop-blur-md border-b border-brand-border-subtle">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 grid grid-cols-2 sm:grid-cols-3 items-center">
        
        {/* Left Column: Brand Identity */}
        <div className="flex items-center justify-start">
          <Link to="/" className="flex items-center gap-2.5 group">
            <UlokoLogo size={34} className="transition-transform group-hover:scale-105 flex-shrink-0" />
            <span className="font-serif font-bold text-2xl tracking-tight text-brand-text-primary">
              ULOKO
            </span>
            <span className="hidden md:inline-block text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-brand-bg-elevated text-brand-accent-primary border border-brand-border-subtle">
              Cloud Kitchen
            </span>
          </Link>
        </div>

        {/* Center Column: Exactly Centered Live Prep Time Badge (Customer View) */}
        <div className="hidden sm:flex items-center justify-center">
          {!isKitchenView && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand-bg-elevated border border-brand-border-subtle text-xs font-medium text-brand-text-secondary whitespace-nowrap">
              <Clock className="w-3.5 h-3.5 text-brand-accent-primary flex-shrink-0" />
              <span>Estimated Prep:</span>
              <span className="font-semibold text-brand-text-primary tabular-numbers">
                25–35 mins
              </span>
            </div>
          )}
        </div>

        {/* Right Column: View Switcher & Mobile Prep Info */}
        <div className="flex items-center justify-end gap-2">
          {/* Mobile-only compact prep time */}
          {!isKitchenView && (
            <div className="sm:hidden flex items-center gap-1 px-2.5 py-1 rounded-full bg-brand-bg-elevated border border-brand-border-subtle text-[11px] font-medium text-brand-text-secondary">
              <Clock className="w-3 h-3 text-brand-accent-primary flex-shrink-0" />
              <span className="font-semibold text-brand-text-primary tabular-numbers">25–35m</span>
            </div>
          )}

          {/* Mode Switcher */}
          {isKitchenView ? (
            <Link
              to="/"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand-bg-surface hover:bg-brand-bg-elevated border border-brand-border-subtle text-xs font-semibold text-brand-text-primary transition-colors whitespace-nowrap"
            >
              <Store className="w-3.5 h-3.5 text-brand-accent-primary" />
              <span>Storefront</span>
            </Link>
          ) : (
            <Link
              to="/admin/dashboard"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand-bg-surface hover:bg-brand-bg-elevated border border-brand-border-subtle text-xs font-semibold text-brand-text-primary transition-colors whitespace-nowrap"
            >
              <LayoutDashboard className="w-3.5 h-3.5 text-brand-accent-primary" />
              <span className="hidden sm:inline">Kitchen Manager</span>
              <span className="sm:hidden">Kitchen</span>
            </Link>
          )}
        </div>

      </div>
    </header>
  );
};
