import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

/**
 * Route guard for admin/kitchen pages.
 * Shows a loading spinner while auth state is checked and redirects unauthenticated
 * users to `/admin/login` while preserving their intended destination.
 */
export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
}) => {
  const location = useLocation();
  const { staff, isLoading, isAuthenticated } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-3 text-brand-text-secondary">
        <Loader2 className="w-8 h-8 animate-spin text-brand-accent-primary" />
        <span className="text-xs font-semibold uppercase tracking-wider">
          Verifying Staff Access...
        </span>
      </div>
    );
  }

  if (!isAuthenticated || !staff) {
    return (
      <Navigate
        to={`/admin/login?redirect=${encodeURIComponent(location.pathname)}`}
        replace
      />
    );
  }

  return <>{children}</>;
};
