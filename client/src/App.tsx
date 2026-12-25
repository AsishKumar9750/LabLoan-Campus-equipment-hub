import React, { useCallback, useEffect, useRef, useState } from 'react';
import { apiRequest, setUnauthorizedHandler } from './api/client';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Layout, type NavPage } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { EquipmentCatalogPage } from './pages/EquipmentCatalogPage';
import { EquipmentDetailPage } from './pages/EquipmentDetailPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { TechnicianDeskPage } from './pages/TechnicianDeskPage';
import { OverduePage } from './pages/OverduePage';
import { DamageReportsPage } from './pages/DamageReportsPage';
import { AdminConsolePage, type AdminTab } from './pages/AdminConsolePage';
import { useAutoRefresh } from './hooks/useAutoRefresh';
import type { Booking, DamageReport, DashboardSummary, Department, Equipment } from './types';

function LabLoanShell() {
  const { user, loading: authLoading, logout } = useAuth();
  const [page, setPage] = useState<NavPage>('dashboard');
  const [adminInitialTab, setAdminInitialTab] = useState<AdminTab | undefined>(undefined);
  const [selectedEquipmentId, setSelectedEquipmentId] = useState<string | null>(null);

  const [departments, setDepartments] = useState<Department[]>([]);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [damageReports, setDamageReports] = useState<DamageReport[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);

  const requestSeqRef = useRef(0);
  const prevUserIdRef = useRef<string | null>(null);

  const isStaff = user?.role === 'technician' || user?.role === 'admin';

  // Wire 401 unauthorized hook to logout cleanly so expired tokens redirect to login
  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
    });
    return () => {
      setUnauthorizedHandler(null);
    };
  }, [logout]);

  // Reset all view and data state whenever user logs out or switches accounts (P0 #1)
  useEffect(() => {
    const nextUserId = user?.id ?? null;
    if (prevUserIdRef.current !== nextUserId) {
      requestSeqRef.current += 1; // invalidate any in-flight responses
      setPage('dashboard');
      setAdminInitialTab(undefined);
      setSelectedEquipmentId(null);
      setDepartments([]);
      setEquipment([]);
      setBookings([]);
      setDamageReports([]);
      setSummary(null);
      setDataError(null);
      setDataLoading(false);
      setIsRefreshing(false);
      setLastUpdated(null);
      setRefreshVersion(0);
      prevUserIdRef.current = nextUserId;
    }
  }, [user?.id]);

  const loadAll = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
      if (!user) return;
      const seq = ++requestSeqRef.current;
      if (silent) {
        setIsRefreshing(true);
      } else {
        setDataLoading(true);
      }
      if (!silent) {
        setDataError(null);
      }
      try {
        const [deptRes, eqRes, bookingRes, summaryRes] = await Promise.all([
          apiRequest<{ departments: Department[] }>('/api/departments'),
          apiRequest<{ equipment: Equipment[] }>('/api/equipment'),
          apiRequest<{ bookings: Booking[] }>('/api/bookings'),
          apiRequest<DashboardSummary>('/api/dashboard/summary'),
        ]);
        if (seq !== requestSeqRef.current) return;

        let nextDamageReports: DamageReport[] = [];
        if (isStaff) {
          const dmgRes = await apiRequest<{ damage_reports: DamageReport[] }>('/api/damage-reports');
          if (seq !== requestSeqRef.current) return;
          nextDamageReports = dmgRes.damage_reports;
        }

        setDepartments(deptRes.departments);
        setEquipment(eqRes.equipment);
        setBookings(bookingRes.bookings);
        setSummary(summaryRes);
        setDamageReports(nextDamageReports);
        setDataError(null);
        setLastUpdated(new Date());
        setRefreshVersion((v) => v + 1);
      } catch (err) {
        if (seq !== requestSeqRef.current) return;
        setDataError(
          err instanceof Error
            ? err.message
            : 'Failed to load LabLoan data. Is the backend server running?',
        );
      } finally {
        if (seq === requestSeqRef.current) {
          setDataLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [user, isStaff],
  );

  useEffect(() => {
    if (user) {
      void loadAll({ silent: false });
    }
  }, [user, loadAll]);

  useAutoRefresh({
    enabled: Boolean(user) && autoRefresh,
    intervalMs: 10000,
    onRefresh: () => loadAll({ silent: true }),
  });

  const handleSelectEquipment = (id: string) => {
    setSelectedEquipmentId(id);
    setPage('equipment-detail');
  };

  const handleNavigate = (p: NavPage, options?: { adminTab?: AdminTab }) => {
    if (p === 'admin') {
      setAdminInitialTab(options?.adminTab);
    } else {
      setAdminInitialTab(undefined);
    }
    setPage(p);
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f2f2ee] text-[#161b19]">
        <div className="text-sm font-medium text-slate-500">Loading LabLoan...</div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const overdueCount = summary?.totals.overdue_bookings ?? 0;
  const openDamageCount = summary?.totals.open_damage_reports ?? 0;
  const pendingApprovalsCount = summary?.totals.pending_approvals ?? 0;

  return (
    <Layout
      activePage={page}
      onNavigate={(p) => handleNavigate(p)}
      overdueCount={overdueCount}
      openDamageCount={openDamageCount}
      pendingApprovalsCount={pendingApprovalsCount}
    >
      {dataError && (
        <div
          role="alert"
          className="mb-5 flex items-center justify-between gap-3 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200"
        >
          <span>{dataError}</span>
          <button
            onClick={() => void loadAll({ silent: false })}
            className="shrink-0 rounded-lg bg-rose-600 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Retry
          </button>
        </div>
      )}
      {page === 'dashboard' && (
        <DashboardPage
          summary={summary}
          loading={dataLoading}
          autoRefresh={autoRefresh}
          onToggleAutoRefresh={() => setAutoRefresh((v) => !v)}
          isRefreshing={isRefreshing}
          lastUpdated={lastUpdated}
          onRefresh={() => void loadAll({ silent: true })}
          onNavigate={handleNavigate}
          onSelectEquipment={handleSelectEquipment}
        />
      )}

      {page === 'catalog' && (
        <EquipmentCatalogPage
          equipment={equipment}
          departments={departments}
          loading={dataLoading}
          onSelectEquipment={handleSelectEquipment}
          onBookingCreated={() => void loadAll({ silent: true })}
        />
      )}

      {page === 'equipment-detail' && selectedEquipmentId && (
        <EquipmentDetailPage
          equipmentId={selectedEquipmentId}
          refreshVersion={refreshVersion}
          onBack={() => setPage('catalog')}
          onChanged={() => void loadAll({ silent: true })}
        />
      )}

      {page === 'my-bookings' && (
        <MyBookingsPage
          bookings={bookings.filter((b) => b.user_id === user.id)}
          loading={dataLoading}
          onSelectEquipment={handleSelectEquipment}
          onChanged={() => void loadAll({ silent: true })}
        />
      )}

      {page === 'tech-desk' && isStaff && (
        <TechnicianDeskPage
          bookings={bookings}
          loading={dataLoading}
          onChanged={() => void loadAll({ silent: true })}
        />
      )}

      {page === 'overdue' && isStaff && (
        <OverduePage
          bookings={bookings}
          loading={dataLoading}
          onChanged={() => void loadAll({ silent: true })}
        />
      )}

      {page === 'damage-reports' && isStaff && (
        <DamageReportsPage
          reports={damageReports}
          equipment={equipment}
          loading={dataLoading}
          onChanged={() => void loadAll({ silent: true })}
        />
      )}

      {page === 'admin' && user.role === 'admin' && (
        <AdminConsolePage
          departments={departments}
          equipment={equipment}
          bookings={bookings}
          initialTab={adminInitialTab}
          onChanged={() => void loadAll({ silent: true })}
        />
      )}
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <LabLoanShell />
    </AuthProvider>
  );
}
