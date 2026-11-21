import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { UlokoLogo } from '@/components/common/UlokoLogo';
import { useAuth } from '@/context/AuthContext';
import { Lock, Mail, User, ArrowRight, ArrowLeft, AlertCircle, ShieldCheck, Zap } from 'lucide-react';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTarget = searchParams.get('redirect') || '/admin/dashboard';

  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // 1-Click Instant Login for staff/testing
  const handleInstantDemoLogin = async (role: 'kitchen' | 'owner') => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const targetEmail = role === 'kitchen' ? 'kitchen@uloko.kitchen' : 'owner@uloko.kitchen';
      await login(targetEmail, 'password123');
      navigate(redirectTarget, { replace: true });
    } catch (err: any) {
      setErrorMessage(err.message || 'Login failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setIsLoading(true);

    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(fullName, email, password);
      }
      navigate(redirectTarget, { replace: true });
    } catch (err: any) {
      setErrorMessage(err.message || 'Operation failed. Please verify credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 sm:px-6 py-12">
      <div className="max-w-md w-full bg-brand-bg-surface rounded-card border border-brand-border-subtle p-6 sm:p-8 shadow-subtle space-y-6">
        
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <UlokoLogo size={46} className="mx-auto" />
          <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-brand-bg-elevated border border-brand-border-subtle text-[11px] font-semibold uppercase tracking-wider text-brand-accent-primary">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Staff Operations Portal</span>
          </div>
          <h1 className="font-serif font-bold text-2xl text-brand-text-primary">
            {mode === 'login' ? 'Sign In to Kitchen Manager' : 'Create Staff Account'}
          </h1>
          <p className="text-xs text-brand-text-secondary">
            Live order queue, cooking tickets, and real-time menu stock management.
          </p>
        </div>

        {/* 1-Click Instant Access Panel */}
        <div className="p-3.5 rounded-brand bg-brand-bg-elevated border border-brand-border-subtle space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-brand-text-primary">
            <div className="flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-brand-accent-primary" />
              <span>Instant Test Access</span>
            </div>
            <span className="text-[10px] text-brand-text-secondary">One-click enter</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => handleInstantDemoLogin('kitchen')}
              className="py-2 px-3 rounded-md bg-brand-bg-surface hover:bg-white border border-brand-border-subtle text-xs font-semibold text-brand-text-primary transition-all active:scale-95 text-center shadow-xs disabled:opacity-50"
            >
              Kitchen Staff →
            </button>
            <button
              type="button"
              disabled={isLoading}
              onClick={() => handleInstantDemoLogin('owner')}
              className="py-2 px-3 rounded-md bg-brand-bg-surface hover:bg-white border border-brand-border-subtle text-xs font-semibold text-brand-text-primary transition-all active:scale-95 text-center shadow-xs disabled:opacity-50"
            >
              Owner / Lead →
            </button>
          </div>
        </div>

        {/* Mode Switcher (Sign In vs Register) */}
        <div className="flex items-center justify-center p-1 rounded-brand bg-brand-bg-elevated border border-brand-border-subtle">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMessage('');
            }}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${
              mode === 'login'
                ? 'bg-brand-text-primary text-brand-bg-surface shadow-xs'
                : 'text-brand-text-secondary hover:text-brand-text-primary'
            }`}
          >
            Sign In with Email
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErrorMessage('');
            }}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${
              mode === 'register'
                ? 'bg-brand-text-primary text-brand-bg-surface shadow-xs'
                : 'text-brand-text-secondary hover:text-brand-text-primary'
            }`}
          >
            Register New Staff
          </button>
        </div>

        {/* Credentials Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {mode === 'register' && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-brand-text-primary">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-brand-text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  placeholder="e.g. Chef Chike Okonjo"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full text-xs pl-9 pr-3 py-2.5 rounded-brand bg-brand-bg-elevated/50 border border-brand-border-subtle focus:outline-none focus:border-brand-text-primary"
                />
              </div>
            </div>
          )}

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
                minLength={6}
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
            <span>
              {isLoading
                ? 'Processing...'
                : mode === 'login'
                ? 'Sign In to Dashboard'
                : 'Create Account & Enter'}
            </span>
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
