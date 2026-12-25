import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { UlokoLogo } from '@/components/common/UlokoLogo';
import { useAuth } from '@/context/AuthContext';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { requestPasswordReset } from '@/services/authService';
import { Lock, Mail, ArrowRight, ArrowLeft, AlertCircle, ShieldCheck } from 'lucide-react';

/**
 * Staff authentication page (`/admin/login`).
 * Supports standard email/password sign-in, forgot-password reset requests,
 * and first-time password setup / recovery links (`?setup=1` or `?reset=1`).
 */
export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTarget = searchParams.get('redirect') || '/admin/dashboard';
  const setupMode = searchParams.get('setup') === '1';
  const resetMode = searchParams.get('reset') === '1';
  const passwordSetupMode = setupMode || resetMode;

  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isForgotPassword, setIsForgotPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setIsLoading(true);

    try {
      if (passwordSetupMode) {
        if (!isSupabaseConfigured || !supabase) {
          throw new Error('Supabase authentication is not configured.');
        }
        if (password.length < 6) {
          throw new Error('Password must be at least 6 characters.');
        }
        if (password !== confirmPassword) {
          throw new Error('Passwords do not match.');
        }

        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw new Error(error.message);
      } else if (isForgotPassword) {
        await requestPasswordReset(email, `${window.location.origin}/admin/login?reset=1`);
        setSuccessMessage('Password reset email sent. Check your inbox to continue.');
        setIsLoading(false);
        return;
      } else {
        await login(email, password);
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
            {passwordSetupMode
              ? resetMode ? 'Create a new password' : 'Set your admin password'
              : isForgotPassword ? 'Reset your password' : 'Admin sign in'}
          </h1>
          <p className="text-xs text-brand-text-secondary">
            Manage the Uloko menu and orders.
          </p>
        </div>

        {/* Credentials Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {!passwordSetupMode && (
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
          )}

          {!isForgotPassword && (
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-brand-text-primary">
              {passwordSetupMode ? 'Create password' : 'Password'}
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
          )}

          {passwordSetupMode && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-brand-text-primary">Confirm password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-brand-text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Repeat your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full text-xs pl-9 pr-3 py-2.5 rounded-brand bg-brand-bg-elevated/50 border border-brand-border-subtle focus:outline-none focus:border-brand-text-primary"
                />
              </div>
            </div>
          )}

          {errorMessage && (
            <div className="alert-danger p-2.5 rounded-brand border flex items-center gap-2 text-xs font-medium">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-2.5 rounded-brand bg-brand-status-success/10 border border-brand-status-success/30 text-brand-status-success text-xs font-medium">
              {successMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2.5 px-4 rounded-brand bg-brand-text-primary hover:opacity-90 text-brand-bg-surface font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-50"
          >
            <span>
              {isLoading
                ? 'Processing...'
                : passwordSetupMode ? 'Save password' : isForgotPassword ? 'Send reset email' : 'Sign In'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {!passwordSetupMode && !isForgotPassword && (
          <div className="text-center -mt-3">
            <button
              type="button"
              onClick={() => {
                setIsForgotPassword(true);
                setErrorMessage('');
                setSuccessMessage('');
              }}
              className="text-xs text-brand-text-secondary hover:text-brand-text-primary underline underline-offset-2"
            >
              Forgot password?
            </button>
          </div>
        )}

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
