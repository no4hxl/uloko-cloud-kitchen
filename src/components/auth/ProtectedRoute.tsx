import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { StaffRole } from '@/types';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: StaffRole[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles,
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

  // Role authorization check (if specific roles are restricted)
  if (allowedRoles && !allowedRoles.includes(staff.role) && staff.role !== 'owner') {
    return (
      <div className="max-w-md mx-auto my-16 p-6 rounded-card bg-brand-bg-surface border border-brand-border-subtle text-center space-y-3">
        <h2 className="font-serif font-bold text-xl text-brand-text-primary">
          Access Restricted
        </h2>
        <p className="text-xs text-brand-text-secondary">
          Your current role (<strong>{staff.role}</strong>) does not have permission to view this section.
        </p>
      </div>
    );
  }

  return <>{children}</>;
};
