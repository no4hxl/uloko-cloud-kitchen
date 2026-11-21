import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { UlokoLogo } from '@/components/common/UlokoLogo';
import { Lock, Mail, ArrowRight, ArrowLeft } from 'lucide-react';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    // Simulated staff authentication
    setTimeout(() => {
      setIsLoading(false);
      navigate('/admin/dashboard');
    }, 600);
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 sm:px-6">
      <div className="max-w-md w-full bg-brand-bg-surface rounded-card border border-brand-border-subtle p-6 sm:p-8 shadow-subtle space-y-6">
        
        <div className="text-center space-y-2">
          <UlokoLogo size={48} className="mx-auto" />
          <h1 className="font-serif font-bold text-2xl text-brand-text-primary">
            Uloko Staff Portal
          </h1>
          <p className="text-xs text-brand-text-secondary">
            Kitchen dispatch queue and stock availability management.
          </p>
        </div>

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

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2.5 px-4 rounded-brand bg-brand-text-primary hover:bg-black text-brand-bg-surface font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-transform active:scale-[0.99] disabled:opacity-50"
          >
            <span>{isLoading ? 'Verifying...' : 'Sign In to Dashboard'}</span>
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
