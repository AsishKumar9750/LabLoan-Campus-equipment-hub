import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  {
    label: 'Admin',
    email: 'admin@labloan.edu',
    desc: 'All departments, users & inventory',
    icon: ShieldCheck,
    badge: 'bg-indigo-100 text-indigo-700',
    tone: 'border-indigo-200/80 hover:border-indigo-400 hover:bg-indigo-50/70',
  },
  {
    label: 'Campus Tech',
    email: 'tech.all@labloan.edu',
    desc: 'Checkouts, returns, reissue & damage',
    icon: Wrench,
    badge: 'bg-amber-100 text-amber-800',
    tone: 'border-amber-200/80 hover:border-amber-400 hover:bg-amber-50/70',
  },
  {
    label: 'ECE Tech',
    email: 'tech.ece@labloan.edu',
    desc: 'Scoped to ECE labs only',
    icon: Wrench,
    badge: 'bg-orange-100 text-orange-800',
    tone: 'border-orange-200/80 hover:border-orange-400 hover:bg-orange-50/70',
  },
  {
    label: 'Student (Alice)',
    email: 'alice@labloan.edu',
    desc: 'Browse, book & track loans',
    icon: UserCheck,
    badge: 'bg-emerald-100 text-emerald-700',
    tone: 'border-emerald-200/80 hover:border-emerald-400 hover:bg-emerald-50/70',
  },
  {
    label: 'Student (Bob)',
    email: 'bob@labloan.edu',
    desc: 'ECE student with overdue scope',
    icon: UserCheck,
    badge: 'bg-teal-100 text-teal-700',
    tone: 'border-teal-200/80 hover:border-teal-400 hover:bg-teal-50/70',
  },
];

function friendlyAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : 'Authentication failed';
  if (/failed to fetch|networkerror|load failed/i.test(raw)) {
    return 'Cannot reach the LabLoan API server. Make sure `npm run dev` is running.';
  }
  return raw;
}

export function LoginPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');

  // Separate form state so switching tabs never leaks demo credentials into Student Sign Up
  const [loginEmail, setLoginEmail] = useState('alice@labloan.edu');
  const [loginPassword, setLoginPassword] = useState('password123');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regStudentId, setRegStudentId] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoadingEmail, setDemoLoadingEmail] = useState<string | null>(null);

  const isBusy = submitting || demoLoadingEmail !== null;

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setError(null);
    setShowPassword(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const cleanEmail = loginEmail.trim().toLowerCase();
        if (!cleanEmail) {
          setError('Please enter your email address.');
          return;
        }
        await login(cleanEmail, loginPassword);
      } else {
        const cleanName = regName.trim();
        const cleanEmail = regEmail.trim().toLowerCase();
        if (cleanName.length < 2) {
          setError('Please enter your full name.');
          return;
        }
        if (regPassword.length < 6) {
          setError('Password must be at least 6 characters.');
          return;
        }
        await register(cleanName, cleanEmail, regPassword, regStudentId.trim() || undefined);
      }
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const quickLogin = async (demoEmail: string) => {
    setError(null);
    setDemoLoadingEmail(demoEmail);
    setLoginEmail(demoEmail);
    try {
      await login(demoEmail, 'password123');
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setDemoLoadingEmail(null);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-center overflow-hidden bg-slate-950 px-4 py-10">
      {/* Subtle decorative glow */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-indigo-600/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-emerald-500/15 blur-3xl" />

      <div className="relative mx-auto grid w-full max-w-5xl gap-10 lg:grid-cols-2 lg:items-center">
        {/* Left column */}
        <div className="text-white">
          <div className="mb-5 inline-flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-2 ring-1 ring-white/15 backdrop-blur">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500 shadow-lg shadow-indigo-500/30">
              <Cpu className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="block text-base font-bold leading-none tracking-tight">LabLoan</span>
              <span className="text-[11px] text-indigo-200">MERN Campus Equipment Hub</span>
            </div>
          </div>

          <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            Campus Lab Equipment, Zero Double-Bookings.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">
            Book Raspberry Pis, sensors, cameras, and test gear across every department with instant
            overlap protection, damage quarantine, overdue flags, and loan reissuing.
          </p>

          <div className="mt-5 flex flex-wrap gap-3 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1 ring-1 ring-white/10">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> Instant Booking
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1 ring-1 ring-white/10">
              <CheckCircle2 className="h-3.5 w-3.5 text-indigo-400" /> Overdue Reissue
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1 ring-1 ring-white/10">
              <CheckCircle2 className="h-3.5 w-3.5 text-amber-400" /> Damage Quarantine
            </span>
          </div>

          <div className="mt-8">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-indigo-300">
              Quick Demo Access · password: <code className="text-white">password123</code>
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {DEMO_ACCOUNTS.map((acct) => {
                const Icon = acct.icon;
                const isThisLoading = demoLoadingEmail === acct.email;
                return (
                  <button
                    key={acct.email}
                    type="button"
                    disabled={isBusy}
                    onClick={() => void quickLogin(acct.email)}
                    className={`flex items-start gap-3 rounded-xl border bg-white/95 p-3 text-left text-slate-900 shadow-sm transition disabled:opacity-60 ${acct.tone}`}
                  >
                    <span className={`mt-0.5 rounded-lg p-1.5 ${acct.badge}`}>
                      {isThisLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Icon className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold leading-tight">{acct.label}</p>
                      <p className="truncate text-[11px] font-mono text-slate-500">{acct.email}</p>
                      <p className="truncate text-[11px] text-slate-600">{acct.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right column: Auth card */}
        <div className="rounded-2xl border border-white/10 bg-white p-6 shadow-2xl sm:p-8">
          <div className="mb-6 flex rounded-xl bg-slate-100 p-1" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => switchMode('login')}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => switchMode('register')}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Student Sign Up
            </button>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
            {mode === 'register' && (
              <>
                <div>
                  <label
                    htmlFor="reg-name"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Full Name
                  </label>
                  <input
                    id="reg-name"
                    required
                    autoComplete="name"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Jordan Lee"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="reg-student-id"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Student ID <span className="text-slate-400">(optional)</span>
                  </label>
                  <input
                    id="reg-student-id"
                    value={regStudentId}
                    onChange={(e) => setRegStudentId(e.target.value)}
                    placeholder="STU-2026-105"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                College Email
              </label>
              <input
                id="auth-email"
                required
                type="email"
                autoComplete="email"
                value={mode === 'login' ? loginEmail : regEmail}
                onChange={(e) =>
                  mode === 'login' ? setLoginEmail(e.target.value) : setRegEmail(e.target.value)
                }
                placeholder="you@labloan.edu"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  required
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  minLength={mode === 'register' ? 6 : 1}
                  value={mode === 'login' ? loginPassword : regPassword}
                  onChange={(e) =>
                    mode === 'login'
                      ? setLoginPassword(e.target.value)
                      : setRegPassword(e.target.value)
                  }
                  placeholder={mode === 'register' ? 'At least 6 characters' : 'Enter password'}
                  className="w-full rounded-lg border border-slate-300 py-2 pl-3 pr-10 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-2 rounded p-0.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700 ring-1 ring-rose-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isBusy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In to LabLoan'
                  : 'Create Student Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
