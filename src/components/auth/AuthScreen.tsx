import { Car, HardDrive, Lock, Mail, ShieldCheck, User, Wrench } from 'lucide-react';
import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import type { CurrencyCode } from '../../types/models';
import { CurrencySelect } from '../common/CurrencySelect';
import { AppFooter } from '../layout/AppFooter';

export function AuthScreen() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signup');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [defaultCurrency, setDefaultCurrency] = useState<CurrencyCode>('USD');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'signup') {
        await signUp({ displayName, email, password, defaultCurrency });
      } else {
        await signIn({ email, password });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="automotive-bg flex min-h-screen flex-col">
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
        {/* Brand Header */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-500/20 to-amber-600/5 shadow-lg shadow-amber-500/10">
            <Car className="h-7 w-7 text-amber-400" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">
            Buck<span className="text-amber-400">My</span>Ride
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Track builds, repairs, parts, garages & spend — stored locally on your device.
          </p>
        </div>

        {/* Auth Card */}
        <div className="rounded-3xl border border-white/10 bg-[#111520]/90 p-6 shadow-2xl backdrop-blur-xl sm:p-7">
          <div className="mb-6 grid grid-cols-2 rounded-2xl border border-white/10 bg-[#090b10] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`rounded-xl py-2.5 text-sm font-semibold transition ${
                mode === 'signup'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign Up
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError(null);
              }}
              className={`rounded-xl py-2.5 text-sm font-semibold transition ${
                mode === 'signin'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400"
                >
                  Driver Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Alex M."
                    className="w-full rounded-xl border border-white/10 bg-[#090b10] py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-amber-500/70 focus:ring-2 focus:ring-amber-500/20"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400"
              >
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-white/10 bg-[#090b10] py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-amber-500/70 focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter your password'}
                  className="w-full rounded-xl border border-white/10 bg-[#090b10] py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-amber-500/70 focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
            </div>

            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="auth-currency"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400"
                >
                  Primary Currency
                </label>
                <CurrencySelect
                  id="auth-currency"
                  value={defaultCurrency}
                  onChange={setDefaultCurrency}
                />
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-300"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400 active:scale-[0.99] disabled:opacity-50"
            >
              <Wrench className="h-4 w-4" />
              {submitting
                ? mode === 'signup'
                  ? 'Creating Garage...'
                  : 'Signing In...'
                : mode === 'signup'
                  ? 'Create Local Account'
                  : 'Sign In to Garage'}
            </button>
          </form>

          {/* Local-first privacy note */}
          <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-white/5 bg-white/[0.02] p-3.5 text-xs text-slate-400">
            <HardDrive className="mt-0.5 h-4 w-4 shrink-0 text-amber-400/80" />
            <p className="leading-relaxed">
              <strong className="text-slate-200">Local-First Storage:</strong> Your account,
              vehicle photos, and build logs stay private in this browser&apos;s IndexedDB. Export a
              JSON backup anytime from Account settings.
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500/80" />
          <span>Works offline · Installable on mobile &amp; desktop</span>
        </div>
        </div>
      </div>

      <AppFooter showBackToTop={false} />
    </div>
  );
}
