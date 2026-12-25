import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { CartProvider } from '@/context/CartContext';
import { AuthProvider } from '@/context/AuthContext';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { Navbar } from '@/components/layout/Navbar';
import { CartDrawer } from '@/components/cart/CartDrawer';
import { FloatingCartButton } from '@/components/cart/FloatingCartButton';
import { HomePage } from '@/pages/customer/HomePage';
import { OrderConfirmationPage } from '@/pages/customer/OrderConfirmationPage';
import { KitchenDashboardPage } from '@/pages/admin/KitchenDashboardPage';
import { AdminLoginPage } from '@/pages/admin/AdminLoginPage';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';

/**
 * Root application shell.
 * Wires up error boundaries, routing, authentication/cart contexts,
 * and global customer UI (navbar, floating cart button, and slide-out cart drawer).
 */
export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <div className="min-h-screen flex flex-col bg-brand-bg-primary text-brand-text-primary font-sans antialiased">
            <Navbar />
            <main className="flex-1">
              <Routes>
                {/* Customer Routes */}
                <Route path="/" element={<HomePage />} />
                <Route path="/order-confirmed" element={<OrderConfirmationPage />} />

                {/* Operations & Staff Routes */}
                <Route path="/admin/login" element={<AdminLoginPage />} />
                <Route
                  path="/admin/dashboard"
                  element={
                    <ProtectedRoute>
                      <KitchenDashboardPage />
                    </ProtectedRoute>
                  }
                />

                {/* Fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
            
            {/* Floating Cart Trigger at bottom-right */}
            <FloatingCartButton />

            {/* Slide-out Cart Drawer */}
            <CartDrawer />
          </div>
        </CartProvider>
      </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
};
