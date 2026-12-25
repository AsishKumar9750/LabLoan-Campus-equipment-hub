import React, { useState } from 'react';
import {
  AlertTriangle,
  CalendarCheck,
  ClipboardCheck,
  Cpu,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export type NavPage =
  | 'dashboard'
  | 'catalog'
  | 'equipment-detail'
  | 'my-bookings'
  | 'tech-desk'
  | 'overdue'
  | 'damage-reports'
  | 'admin';

interface LayoutProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  overdueCount: number;
  openDamageCount: number;
  pendingApprovalsCount?: number;
  children: React.ReactNode;
}

export function Layout({
  activePage,
  onNavigate,
  overdueCount,
  openDamageCount,
  pendingApprovalsCount = 0,
  children,
}: LayoutProps) {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isStaff = user?.role === 'technician' || user?.role === 'admin';
  const isAdmin = user?.role === 'admin';

  const navItems: Array<{
    id: NavPage;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    badgeTone?: 'rose' | 'amber';
    show: boolean;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, show: true },
    { id: 'catalog', label: 'Equipment Catalog', icon: Cpu, show: true },
    { id: 'my-bookings', label: 'My Bookings', icon: CalendarCheck, show: true },
    { id: 'tech-desk', label: 'Technician Desk', icon: ClipboardCheck, show: isStaff },
    {
      id: 'overdue',
      label: 'Overdue Items',
      icon: AlertTriangle,
      badge: overdueCount,
      badgeTone: 'rose',
      show: isStaff,
    },
    {
      id: 'damage-reports',
      label: 'Damage Reports',
      icon: Wrench,
      badge: openDamageCount,
      badgeTone: 'amber',
      show: isStaff,
    },
    {
      id: 'admin',
      label: 'Admin Console',
      icon: Shield,
      badge: pendingApprovalsCount,
      badgeTone: 'amber',
      show: isAdmin,
    },
  ];

  const handleNav = (id: NavPage) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-100">
      <div className="flex items-center gap-3 border-b border-slate-800 px-5 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500 text-white shadow-sm">
          <Cpu className="h-5 w-5" />
        </div>
        <div>
          <span className="block text-base font-bold tracking-tight text-white">LabLoan</span>
          <p className="text-xs text-slate-400">Campus Equipment Hub</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {navItems
          .filter((item) => item.show)
          .map((item) => {
            const Icon = item.icon;
            const isActive =
              activePage === item.id ||
              (activePage === 'equipment-detail' && item.id === 'catalog');
            return (
              <button
                key={item.id}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleNav(item.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </span>
                {item.badge && item.badge > 0 ? (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      item.badgeTone === 'rose'
                        ? 'bg-rose-500 text-white'
                        : 'bg-amber-500 text-slate-950'
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
      </nav>

      <div className="border-t border-slate-800 p-4">
        <div className="mb-3 rounded-lg bg-slate-800/70 p-3">
          <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
          <p className="truncate text-xs text-slate-400">{user?.email}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <span className="inline-flex rounded-full bg-indigo-500/20 px-2 py-0.5 text-[11px] font-medium capitalize text-indigo-300">
              {user?.role}
            </span>
            {user?.role === 'technician' && (
              <span className="inline-flex rounded-full bg-slate-700 px-2 py-0.5 text-[11px] text-slate-300">
                {user.department_name || 'All Depts'}
              </span>
            )}
          </div>
        </div>
        <button
          onClick={logout}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-64 max-w-[80vw]">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1 text-slate-400 hover:text-white"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-base font-bold text-slate-900">LabLoan</span>
          </div>
          {overdueCount > 0 && isStaff && (
            <button
              onClick={() => handleNav('overdue')}
              className="rounded-full bg-rose-100 px-2.5 py-1 text-xs font-semibold text-rose-800"
            >
              {overdueCount} Overdue
            </button>
          )}
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
