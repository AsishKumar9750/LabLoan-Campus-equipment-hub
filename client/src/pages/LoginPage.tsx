import React, { useState } from 'react';
import {
  AlertCircle,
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
    desc: 'All departments, users, and inventory',
    icon: ShieldCheck,
    badge: 'bg-blue-50 text-blue-700',
  },
  {
    label: 'Campus Tech',
    email: 'tech.all@labloan.edu',
    desc: 'Check-outs, returns, reissue, and damage',
    icon: Wrench,
    badge: 'bg-amber-50 text-amber-800',
  },
  {
    label: 'ECE Tech',
    email: 'tech.ece@labloan.edu',
    desc: 'Scoped to ECE labs only',
    icon: Wrench,
    badge: 'bg-orange-50 text-orange-800',
  },
  {
    label: 'Student (Alice)',
    email: 'alice@labloan.edu',
    desc: 'Browse, book, and track loans',
    icon: UserCheck,
    badge: 'bg-emerald-50 text-emerald-700',
  },
  {
    label: 'Student (Bob)',
    email: 'bob@labloan.edu',
    desc: 'ECE student account',
    icon: UserCheck,
    badge: 'bg-teal-50 text-teal-700',
  },
];

function friendlyAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : 'Authentication failed';
  if (/failed to fetch|networkerror|load failed/i.test(raw)) {
    return 'Cannot reach the LabLoan server. Check that `npm run dev` is running.';
  }
  return raw;
}

export function LoginPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');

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
          setError('Enter your college email address.');
          return;
        }
        await login(cleanEmail, loginPassword);
      } else {
        const cleanName = regName.trim();
        const cleanEmail = regEmail.trim().toLowerCase();
        if (cleanName.length < 2) {
          setError('Enter your full name.');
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
    <div className="grid min-h-screen bg-[#f5f7fa] lg:grid-cols-[1.15fr_0.85fr]">
      {/* Left panel: Architectural lab ledger */}
      <div className="lab-grid-bg flex flex-col justify-between bg-[#0f1f2e] px-6 py-10 text-white sm:px-12 lg:px-16 lg:py-14">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600">
            <Cpu className="h-5 w-5 text-white" />
          </div>
          <div>
            <span className="block text-base font-semibold tracking-tight">LabLoan</span>
            <span className="text-xs text-slate-400">Equipment lending across departments</span>
          </div>
        </div>

        <div className="my-12 max-w-xl">
          <h1 className="text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl">
            Track lab gear from booking to return without double-bookings.
          </h1>
          <p className="mt-4 max-w-[60ch] text-sm leading-relaxed text-slate-300 sm:text-base">
            Students book Raspberry Pis, sensor kits, cameras, and test instruments instantly. Lab
            technicians handle check-outs, damage quarantine, overdue flags, and loan extensions.
          </p>

          <div className="mt-10 border-t border-white/10 pt-6">
            <p className="mb-3 text-xs font-medium text-slate-300">
              Demo accounts (password: <code className="text-white">password123</code>)
            </p>
            <div className="divide-y divide-white/10 overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]">
              {DEMO_ACCOUNTS.map((acct) => {
                const Icon = acct.icon;
                const isThisLoading = demoLoadingEmail === acct.email;
                return (
                  <button
                    key={acct.email}
                    type="button"
                    disabled={isBusy}
                    onClick={() => void quickLogin(acct.email)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-white/[0.07] disabled:opacity-60"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className={`shrink-0 rounded-lg p-1.5 ${acct.badge}`}>
                        {isThisLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Icon className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white">{acct.label}</p>
                        <p className="truncate text-xs text-slate-400">{acct.desc}</p>
                      </div>
                    </div>
                    <span className="hidden shrink-0 font-mono text-xs text-slate-400 sm:inline">
                      {acct.email}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-500">
          Departments covered: Computer Science, ECE, Robotics, Physics and Media
        </p>
      </div>

      {/* Right panel: Clean auth surface */}
      <div className="flex items-center justify-center px-6 py-12 sm:px-10">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8">
          <div className="mb-6">
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">
              {mode === 'login' ? 'Sign in to LabLoan' : 'Create a student account'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {mode === 'login'
                ? 'Use your college credentials or pick a demo account on the left.'
                : 'New accounts are created with student booking access.'}
            </p>
          </div>

          <div className="mb-6 flex rounded-lg bg-slate-100 p-1" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => switchMode('login')}
              className={`flex-1 rounded-md py-2 text-sm font-medium transition ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => switchMode('register')}
              className={`flex-1 rounded-md py-2 text-sm font-medium transition ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-xs'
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
                    Full name
                  </label>
                  <input
                    id="reg-name"
                    required
                    autoComplete="name"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Jordan Lee"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="reg-student-id"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Student ID <span className="text-slate-500">(optional)</span>
                  </label>
                  <input
                    id="reg-student-id"
                    value={regStudentId}
                    onChange={(e) => setRegStudentId(e.target.value)}
                    placeholder="STU-2026-105"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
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
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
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
                  className="w-full rounded-lg border border-slate-300 py-2 pl-3 pr-10 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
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
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-800 disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting
                ? 'Signing in...'
                : mode === 'login'
                  ? 'Sign in'
                  : 'Create student account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
