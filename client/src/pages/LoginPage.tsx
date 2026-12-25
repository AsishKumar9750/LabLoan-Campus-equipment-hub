import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Cpu,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  User,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

type Portal = 'member' | 'admin';

interface DemoAccount {
  name: string;
  roleLabel: string;
  group: 'admin' | 'technician' | 'student';
  email: string;
  password: string;
  scope: string;
  icon: React.ComponentType<{ className?: string }>;
  chipClass: string;
}

const MEMBER_DEMO_ACCOUNTS: DemoAccount[] = [
  {
    name: 'Priya',
    roleLabel: 'Campus Tech',
    group: 'technician',
    email: 'tech.all@labloan.edu',
    password: 'password123',
    scope: 'All depts — check-out & returns',
    icon: Wrench,
    chipClass: 'bg-amber-50 text-amber-800',
  },
  {
    name: 'Ethan',
    roleLabel: 'ECE Tech',
    group: 'technician',
    email: 'tech.ece@labloan.edu',
    password: 'password123',
    scope: 'ECE labs (B-204, B-208)',
    icon: Wrench,
    chipClass: 'bg-orange-50 text-orange-800',
  },
  {
    name: 'Nadia',
    roleLabel: 'Robotics Tech',
    group: 'technician',
    email: 'tech.rob@labloan.edu',
    password: 'password123',
    scope: 'ROB lab (C-110)',
    icon: Wrench,
    chipClass: 'bg-sky-50 text-sky-800',
  },
  {
    name: 'Alice',
    roleLabel: 'CS Student',
    group: 'student',
    email: 'alice@labloan.edu',
    password: 'password123',
    scope: 'STU-2026-041',
    icon: User,
    chipClass: 'bg-emerald-50 text-emerald-700',
  },
  {
    name: 'Bob',
    roleLabel: 'ECE Student',
    group: 'student',
    email: 'bob@labloan.edu',
    password: 'password123',
    scope: 'STU-2026-088',
    icon: User,
    chipClass: 'bg-teal-50 text-teal-700',
  },
  {
    name: 'Charlie',
    roleLabel: 'ROB Student',
    group: 'student',
    email: 'charlie@labloan.edu',
    password: 'password123',
    scope: 'STU-2026-112',
    icon: User,
    chipClass: 'bg-cyan-50 text-cyan-700',
  },
  {
    name: 'Diana',
    roleLabel: 'PHY Student',
    group: 'student',
    email: 'diana@labloan.edu',
    password: 'password123',
    scope: 'STU-2026-147',
    icon: User,
    chipClass: 'bg-indigo-50 text-indigo-700',
  },
];

const ADMIN_DEMO_ACCOUNTS: DemoAccount[] = [
  {
    name: 'Dr. Maya',
    roleLabel: 'Admin',
    group: 'admin',
    email: 'admin@labloan.edu',
    password: 'password123',
    scope: 'Full control over approvals, departments, labs, inventory, users, and overrides',
    icon: ShieldCheck,
    chipClass: 'bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/30',
  },
];

function friendlyAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : 'Sign-in failed.';
  if (/failed to fetch|networkerror|load failed/i.test(raw)) {
    return 'Cannot reach the LabLoan server. Check that npm run dev is running.';
  }
  return raw;
}

export function LoginPage() {
  const { login, register } = useAuth();
  const [portal, setPortal] = useState<Portal>('member');
  const [memberMode, setMemberMode] = useState<'login' | 'register'>('login');

  // Completely isolated form states so switching portals or modes never leaks stale inputs
  const [memberEmail, setMemberEmail] = useState('');
  const [memberPassword, setMemberPassword] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regStudentId, setRegStudentId] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoadingEmail, setDemoLoadingEmail] = useState<string | null>(null);

  const isBusy = submitting || demoLoadingEmail !== null;
  const isAdminPortal = portal === 'admin';
  const isRegister = portal === 'member' && memberMode === 'register';
  const activeAccounts = isAdminPortal ? ADMIN_DEMO_ACCOUNTS : MEMBER_DEMO_ACCOUNTS;

  const switchPortal = (next: Portal) => {
    setPortal(next);
    setError(null);
    setShowPassword(false);
  };

  const switchMemberMode = (next: 'login' | 'register') => {
    setMemberMode(next);
    setError(null);
    setShowPassword(false);
  };

  const fillAccount = (acct: DemoAccount) => {
    setError(null);
    if (isAdminPortal) {
      setAdminEmail(acct.email);
      setAdminPassword(acct.password);
    } else {
      setMemberMode('login');
      setMemberEmail(acct.email);
      setMemberPassword(acct.password);
    }
  };

  const copyCredentials = async (acct: DemoAccount) => {
    try {
      await navigator.clipboard.writeText(`${acct.email} / ${acct.password}`);
      setCopiedEmail(acct.email);
      setTimeout(() => setCopiedEmail(null), 1500);
    } catch {
      fillAccount(acct);
    }
  };

  const quickLogin = async (acct: DemoAccount) => {
    setError(null);
    fillAccount(acct);
    setDemoLoadingEmail(acct.email);
    try {
      await login(acct.email, acct.password, portal);
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setDemoLoadingEmail(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (isRegister) {
        const cleanName = regName.trim();
        const cleanEmail = regEmail.trim().toLowerCase();
        if (cleanName.length < 2) {
          setError('Enter your full name.');
          return;
        }
        if (!cleanEmail) {
          setError('Enter your college email address.');
          return;
        }
        if (regPassword.length < 6) {
          setError('Password must be at least 6 characters.');
          return;
        }
        await register(cleanName, cleanEmail, regPassword, regStudentId.trim() || undefined);
      } else {
        const rawEmail = isAdminPortal ? adminEmail : memberEmail;
        const rawPassword = isAdminPortal ? adminPassword : memberPassword;
        const cleanEmail = rawEmail.trim().toLowerCase();
        if (!cleanEmail) {
          setError('Enter your email address.');
          return;
        }
        if (!rawPassword) {
          setError('Enter your password.');
          return;
        }
        await login(cleanEmail, rawPassword, portal);
      }
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const emailValue = isRegister ? regEmail : isAdminPortal ? adminEmail : memberEmail;
  const passwordValue = isRegister ? regPassword : isAdminPortal ? adminPassword : memberPassword;

  const setEmailValue = (val: string) => {
    if (isRegister) setRegEmail(val);
    else if (isAdminPortal) setAdminEmail(val);
    else setMemberEmail(val);
  };

  const setPasswordValue = (val: string) => {
    if (isRegister) setRegPassword(val);
    else if (isAdminPortal) setAdminPassword(val);
    else setMemberPassword(val);
  };

  return (
    <div
      className={`min-h-screen transition-colors duration-200 ${
        isAdminPortal ? 'bg-[#0f1f2e]' : 'bg-[#f4f6f9]'
      }`}
    >
      <div className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-4 py-10 sm:px-6">
        {/* Top brand bar */}
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
                isAdminPortal ? 'bg-amber-400 text-slate-950' : 'bg-blue-700 text-white'
              }`}
            >
              {isAdminPortal ? <ShieldCheck className="h-5 w-5" /> : <Cpu className="h-5 w-5" />}
            </div>
            <div>
              <span
                className={`block text-lg font-semibold leading-tight tracking-tight ${
                  isAdminPortal ? 'text-white' : 'text-slate-900'
                }`}
              >
                LabLoan
              </span>
            <span
                className={`text-xs ${isAdminPortal ? 'text-slate-300' : 'text-slate-600'}`}
              >
                College lab equipment booking and tracking
              </span>
            </div>
          </div>

          {/* Two separate portal tabs */}
          <div
            role="tablist"
            aria-label="Choose login portal"
            className={`inline-flex rounded-xl border p-1 ${
              isAdminPortal
                ? 'border-white/15 bg-white/10'
                : 'border-slate-200 bg-white shadow-xs'
            }`}
          >
            <button
              type="button"
              role="tab"
              aria-selected={portal === 'member'}
              disabled={isBusy}
              onClick={() => switchPortal('member')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition disabled:opacity-60 ${
                portal === 'member'
                  ? 'bg-blue-700 text-white shadow-xs'
                  : isAdminPortal
                    ? 'text-slate-200 hover:bg-white/10'
                    : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <User className="h-4 w-4" />
              Student & Lab Tech
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={portal === 'admin'}
              disabled={isBusy}
              onClick={() => switchPortal('admin')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition disabled:opacity-60 ${
                portal === 'admin'
                  ? 'bg-amber-400 text-slate-950 shadow-xs'
                  : isAdminPortal
                    ? 'text-slate-200 hover:bg-white/10'
                    : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              Admin Console
            </button>
          </div>
        </header>

        {/* Main split surface */}
        <div
          className={`grid overflow-hidden rounded-2xl border shadow-sm lg:grid-cols-[1.05fr_0.95fr] ${
            isAdminPortal
              ? 'border-white/15 bg-white/[0.04]'
              : 'border-slate-200 bg-white'
          }`}
        >
          {/* Left: Auth form */}
          <div className="bg-white p-5 sm:p-10">
            <div className="mb-6">
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                {isAdminPortal
                  ? 'Admin console sign in'
                  : isRegister
                    ? 'Create a student account'
                    : 'Student & technician sign in'}
              </h1>
              <p className="mt-1.5 text-sm text-slate-600">
                {isAdminPortal
                  ? 'Manage every department, lab room, instrument, user role, and overdue override.'
                  : isRegister
                    ? 'Register with your college email to book instruments across departments.'
                    : 'Sign in to book lab gear, check pickup times, or manage department check-outs.'}
              </p>
            </div>

            {!isAdminPortal && (
              <div className="mb-6 flex gap-5 border-b border-slate-200 text-sm">
                <button
                  type="button"
                  disabled={isBusy}
                  aria-pressed={memberMode === 'login'}
                  onClick={() => switchMemberMode('login')}
                  className={`border-b-2 pb-2.5 font-medium transition disabled:opacity-60 ${
                    memberMode === 'login'
                      ? 'border-blue-700 text-blue-700'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  aria-pressed={memberMode === 'register'}
                  onClick={() => switchMemberMode('register')}
                  className={`border-b-2 pb-2.5 font-medium transition disabled:opacity-60 ${
                    memberMode === 'register'
                      ? 'border-blue-700 text-blue-700'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Student sign up
                </button>
              </div>
            )}

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
              {isRegister && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                </div>
              )}

              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Email address
                </label>
                <input
                  id="login-email"
                  required
                  type="email"
                  autoComplete="email"
                  value={emailValue}
                  onChange={(e) => setEmailValue(e.target.value)}
                  placeholder={isAdminPortal ? 'admin@labloan.edu' : 'you@labloan.edu'}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    required
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={isRegister ? 'new-password' : 'current-password'}
                    minLength={isRegister ? 6 : 1}
                    value={passwordValue}
                    onChange={(e) => setPasswordValue(e.target.value)}
                    placeholder={isRegister ? 'At least 6 characters' : 'Enter your password'}
                    className="w-full rounded-lg border border-slate-300 py-2.5 pl-3 pr-10 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-pressed={showPassword}
                    aria-controls="login-password"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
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
                className={`inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition disabled:opacity-50 ${
                  isAdminPortal
                    ? 'bg-slate-900 text-white hover:bg-slate-800'
                    : 'bg-blue-700 text-white hover:bg-blue-800'
                }`}
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {submitting
                  ? 'Please wait...'
                  : isRegister
                    ? 'Create student account'
                    : isAdminPortal
                      ? 'Sign in to admin console'
                      : 'Sign in'}
              </button>
            </form>
          </div>

          {/* Right: Scoped dummy credentials */}
          <aside
            className={`flex flex-col justify-between p-7 sm:p-10 ${
              isAdminPortal
                ? 'lab-grid-bg border-t border-white/10 bg-[#0b1722] text-white lg:border-l lg:border-t-0'
                : 'border-t border-slate-200 bg-slate-50 text-slate-900 lg:border-l lg:border-t-0'
            }`}
          >
            <div>
              <h2
                className={`text-sm font-semibold ${
                  isAdminPortal ? 'text-white' : 'text-slate-900'
                }`}
              >
                {isAdminPortal ? 'Dummy admin credentials' : 'Dummy student & technician credentials'}
              </h2>
              <p
                className={`mt-1 text-xs leading-relaxed ${
                  isAdminPortal ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                {isAdminPortal
                  ? 'Admin access is restricted to this tab. Public registration is disabled.'
                  : 'Click Sign in on any account to enter right away, or Fill form to populate the inputs.'}
              </p>

              <div className="mt-4 space-y-4">
                {isAdminPortal ? (
                  activeAccounts.map((acct) => {
                    const Icon = acct.icon;
                    const isThisLoading = demoLoadingEmail === acct.email;
                    const isCopied = copiedEmail === acct.email;
                    return (
                      <div
                        key={acct.email}
                        className="rounded-xl border border-white/15 bg-white/[0.04] p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span className={`rounded-lg p-1.5 ${acct.chipClass}`}>
                              <Icon className="h-4 w-4" />
                            </span>
                            <div>
                              <p className="text-sm font-semibold leading-tight text-white">
                                {acct.name} ({acct.roleLabel})
                              </p>
                              <p className="mt-0.5 text-xs text-slate-400">{acct.scope}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => void copyCredentials(acct)}
                            aria-label={`Copy credentials for ${acct.name}`}
                            className="rounded-md p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
                          >
                            {isCopied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                          </button>
                        </div>

                        <div className="mt-2.5 grid grid-cols-1 gap-1 rounded-lg bg-slate-950/60 px-2.5 py-2 font-mono text-[11px] text-slate-300">
                          <div>Email: {acct.email}</div>
                          <div>Pass: {acct.password}</div>
                        </div>

                        <div className="mt-2.5 flex justify-end gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => fillAccount(acct)}
                            className="rounded-lg border border-white/20 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:bg-white/10 disabled:opacity-50"
                          >
                            Fill form
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void quickLogin(acct)}
                            className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-2.5 py-1 text-xs font-medium text-slate-950 transition hover:bg-amber-300 disabled:opacity-50"
                          >
                            {isThisLoading && <Loader2 className="h-3 w-3 animate-spin" />}
                            {isThisLoading ? 'Signing in...' : 'Sign in'}
                          </button>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <>
                    <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] text-slate-600">
                      Shared password for all demo accounts:{' '}
                      <code className="rounded bg-slate-100 px-1 py-0.5 font-mono font-semibold text-slate-800">
                        password123
                      </code>
                    </div>

                    {(['technician', 'student'] as const).map((group) => {
                      const groupAccounts = MEMBER_DEMO_ACCOUNTS.filter((a) => a.group === group);
                      return (
                        <div key={group}>
                          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                            {group === 'technician' ? 'Lab Technicians' : 'Students'}
                          </p>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {groupAccounts.map((acct) => {
                              const Icon = acct.icon;
                              const isThisLoading = demoLoadingEmail === acct.email;
                              const isCopied = copiedEmail === acct.email;
                              return (
                                <div
                                  key={acct.email}
                                  className="rounded-xl border border-slate-200 bg-white p-2.5"
                                >
                                  <div className="flex items-start justify-between gap-1.5">
                                    <div className="flex min-w-0 items-center gap-2">
                                      <span className={`shrink-0 rounded-md p-1 ${acct.chipClass}`}>
                                        <Icon className="h-3.5 w-3.5" />
                                      </span>
                                      <div className="min-w-0">
                                        <p className="truncate text-xs font-semibold leading-tight text-slate-900">
                                          {acct.name}{' '}
                                          <span className="font-normal text-slate-500">
                                            ({acct.roleLabel})
                                          </span>
                                        </p>
                                        <p className="truncate text-[10px] text-slate-500">
                                          {acct.scope}
                                        </p>
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => void copyCredentials(acct)}
                                      aria-label={`Copy credentials for ${acct.name}`}
                                      className="shrink-0 rounded p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                                    >
                                      {isCopied ? (
                                        <Check className="h-3 w-3 text-emerald-500" />
                                      ) : (
                                        <Copy className="h-3 w-3" />
                                      )}
                                    </button>
                                  </div>

                                  <p className="mt-1.5 truncate rounded bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-700">
                                    {acct.email}
                                  </p>

                                  <div className="mt-2 flex gap-1.5">
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => fillAccount(acct)}
                                      className="flex-1 rounded-md border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                                    >
                                      Fill
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => void quickLogin(acct)}
                                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-md bg-blue-700 px-2 py-1 text-[11px] font-medium text-white transition hover:bg-blue-800 disabled:opacity-50"
                                    >
                                      {isThisLoading && <Loader2 className="h-3 w-3 animate-spin" />}
                                      {isThisLoading ? '...' : 'Sign in'}
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </>
                )}
              </div>
            </div>

            <p
              className={`mt-6 text-xs ${
                isAdminPortal ? 'text-slate-300' : 'text-slate-600'
              }`}
            >
              {isAdminPortal
                ? 'Need a student or lab tech login? Use the Student & Lab Tech tab above.'
                : 'Managing departments, inventory, or roles? Switch to Admin Console above.'}
            </p>
          </aside>
        </div>
      </div>
    </div>
  );
}
