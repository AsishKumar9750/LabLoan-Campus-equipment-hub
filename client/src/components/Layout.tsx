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
    badgeTone?: 'red' | 'amber';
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
      badgeTone: 'red',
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
    <div className="flex h-full flex-col bg-[#18221e] text-[#e8ebe9]">
      <div className="flex items-center gap-3 border-b border-[#2d3e37] px-4 py-4">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-[#c2410c] text-white">
          <Cpu className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <span className="block text-sm font-bold tracking-tight text-white">LabLoan</span>
          <p className="truncate font-mono text-[10px] tracking-wide text-[#9db0a7]">
            EQUIPMENT CRIB
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 px-2.5 py-3">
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
                className={`flex w-full items-center justify-between rounded px-2.5 py-2 text-[13px] font-medium transition-colors ${
                  isActive
                    ? 'bg-[#c2410c] text-white'
                    : 'text-[#c3cec9] hover:bg-[#22302a] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </span>
                {item.badge && item.badge > 0 ? (
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                      item.badgeTone === 'red'
                        ? 'bg-red-600 text-white'
                        : 'bg-amber-400 text-[#18221e]'
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
      </nav>

      <div className="border-t border-[#2d3e37] p-3">
        <div className="mb-2.5 rounded border border-[#2d3e37] bg-[#22302a] p-2.5">
          <p className="truncate text-xs font-semibold text-white">{user?.name}</p>
          <p className="truncate text-[11px] text-[#a7b7b0]">{user?.email}</p>
          <div className="mt-2 flex flex-wrap gap-1">
            <span className="inline-flex rounded border border-[#3a4f46] bg-[#18221e] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wide text-[#d4ded9]">
              {user?.role}
            </span>
            {user?.role === 'technician' && (
              <span className="inline-flex rounded border border-[#3a4f46] bg-[#18221e] px-1.5 py-0.5 text-[10px] text-[#b8c7c0]">
                {user.department_name || 'All Depts'}
              </span>
            )}
          </div>
        </div>
        <button
          onClick={logout}
          className="flex w-full items-center justify-center gap-2 rounded border border-[#3a4f46] px-3 py-1.5 text-xs font-medium text-[#d0dad5] transition-colors hover:bg-[#22302a] hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f2f2ee] text-[#161b19]">
      <aside className="hidden w-60 shrink-0 border-r border-[#2d3e37] lg:block">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-[#18221e]/60" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-60 max-w-[80vw] border-r border-[#2d3e37]">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-2.5 top-3.5 rounded p-1 text-[#a7b7b0] hover:text-white"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-[#d4d4cb] bg-white px-4 py-2.5 lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded border border-[#d4d4cb] p-1.5 text-[#161b19] hover:bg-[#f2f2ee]"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="text-sm font-bold tracking-tight text-[#161b19]">LabLoan</span>
          </div>
          {overdueCount > 0 && isStaff && (
            <button
              onClick={() => handleNav('overdue')}
              className="rounded border border-red-300 bg-red-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-red-900"
            >
              {overdueCount} Overdue
            </button>
          )}
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-7">{children}</main>
      </div>
    </div>
  );
}
