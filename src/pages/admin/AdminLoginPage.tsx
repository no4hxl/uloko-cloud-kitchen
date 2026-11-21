import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { UlokoLogo } from '@/components/common/UlokoLogo';
import { useAuth } from '@/context/AuthContext';
import { isSupabaseConfigured } from '@/lib/supabase';
import { Lock, Mail, ArrowRight, ArrowLeft, AlertCircle, ShieldCheck } from 'lucide-react';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTarget = searchParams.get('redirect') || '/admin/dashboard';

  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setIsLoading(true);

    try {
      await login(email, password);
      navigate(redirectTarget, { replace: true });
    } catch (err: any) {
      setErrorMessage(err.message || 'Login failed. Please verify credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  // Quick fill helper for testing/offline mode
  const fillDemoCredentials = (role: 'owner' | 'kitchen') => {
    if (role === 'owner') {
      setEmail('owner@uloko.kitchen');
      setPassword('password123');
    } else {
      setEmail('kitchen@uloko.kitchen');
      setPassword('password123');
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 sm:px-6 py-12">
      <div className="max-w-md w-full bg-brand-bg-surface rounded-card border border-brand-border-subtle p-6 sm:p-8 shadow-subtle space-y-6">
        
        <div className="text-center space-y-2">
          <UlokoLogo size={48} className="mx-auto" />
          <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-brand-bg-elevated border border-brand-border-subtle text-[11px] font-semibold uppercase tracking-wider text-brand-accent-primary">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Authorized Staff Only</span>
          </div>
          <h1 className="font-serif font-bold text-2xl text-brand-text-primary">
            Uloko Kitchen Portal
          </h1>
          <p className="text-xs text-brand-text-secondary">
            Kitchen dispatch queue, ticket progression, and stock management.
          </p>
        </div>

        {/* Demo Mode Helper Banner */}
        {!isSupabaseConfigured && (
          <div className="p-3 rounded-brand bg-brand-bg-elevated/80 border border-brand-border-subtle text-xs space-y-1.5">
            <div className="font-semibold text-brand-text-primary flex items-center justify-between">
              <span>Quick Test Logins:</span>
              <span className="text-[10px] font-bold text-brand-accent-primary uppercase">Demo Mode</span>
            </div>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => fillDemoCredentials('kitchen')}
                className="flex-1 py-1 px-2 rounded-md bg-brand-bg-surface hover:bg-white border border-brand-border-subtle text-[11px] font-medium text-brand-text-primary transition-colors text-center"
              >
                Kitchen Staff
              </button>
              <button
                type="button"
                onClick={() => fillDemoCredentials('owner')}
                className="flex-1 py-1 px-2 rounded-md bg-brand-bg-surface hover:bg-white border border-brand-border-subtle text-[11px] font-medium text-brand-text-primary transition-colors text-center"
              >
                Owner / Manager
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-brand-text-primary">
              Staff Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-brand-text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                placeholder="staff@uloko.kitchen"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full text-xs pl-9 pr-3 py-2.5 rounded-brand bg-brand-bg-elevated/50 border border-brand-border-subtle focus:outline-none focus:border-brand-text-primary"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-brand-text-primary">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-brand-text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full text-xs pl-9 pr-3 py-2.5 rounded-brand bg-brand-bg-elevated/50 border border-brand-border-subtle focus:outline-none focus:border-brand-text-primary"
              />
            </div>
          </div>

          {errorMessage && (
            <div className="p-2.5 rounded-brand bg-red-50 border border-red-200 flex items-center gap-2 text-xs text-red-800 font-medium">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-700" />
              <span>{errorMessage}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2.5 px-4 rounded-brand bg-brand-text-primary hover:bg-black text-brand-bg-surface font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-transform active:scale-[0.99] disabled:opacity-50"
          >
            <span>{isLoading ? 'Verifying Access...' : 'Sign In to Dashboard'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="text-center pt-2">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-brand-text-secondary hover:text-brand-text-primary"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Public Storefront</span>
          </Link>
        </div>

      </div>
    </div>
  );
};
