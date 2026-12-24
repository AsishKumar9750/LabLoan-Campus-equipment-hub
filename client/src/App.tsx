import React, { useCallback, useEffect, useState } from 'react';
import { apiRequest } from './api/client';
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
import { AdminConsolePage } from './pages/AdminConsolePage';
import type { Booking, DamageReport, DashboardSummary, Department, Equipment } from './types';

function LabLoanShell() {
  const { user, loading: authLoading } = useAuth();
  const [page, setPage] = useState<NavPage>('dashboard');
  const [selectedEquipmentId, setSelectedEquipmentId] = useState<string | null>(null);

  const [departments, setDepartments] = useState<Department[]>([]);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [damageReports, setDamageReports] = useState<DamageReport[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const isStaff = user?.role === 'technician' || user?.role === 'admin';

  const loadAll = useCallback(async () => {
    if (!user) return;
    setDataLoading(true);
    setDataError(null);
    try {
      const [deptRes, eqRes, bookingRes, summaryRes] = await Promise.all([
        apiRequest<{ departments: Department[] }>('/api/departments'),
        apiRequest<{ equipment: Equipment[] }>('/api/equipment'),
        apiRequest<{ bookings: Booking[] }>('/api/bookings'),
        apiRequest<DashboardSummary>('/api/dashboard/summary'),
      ]);
      setDepartments(deptRes.departments);
      setEquipment(eqRes.equipment);
      setBookings(bookingRes.bookings);
      setSummary(summaryRes);

      if (isStaff) {
        const dmgRes = await apiRequest<{ damage_reports: DamageReport[] }>('/api/damage-reports');
        setDamageReports(dmgRes.damage_reports);
      } else {
        setDamageReports([]);
      }
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to load LabLoan data. Is the backend server running?');
    } finally {
      setDataLoading(false);
    }
  }, [user, isStaff]);

  useEffect(() => {
    if (user) {
      void loadAll();
    }
  }, [user, loadAll]);

  const handleSelectEquipment = (id: string) => {
    setSelectedEquipmentId(id);
    setPage('equipment-detail');
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-sm font-medium text-slate-500">Loading LabLoan...</div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const overdueCount = summary?.totals.overdue_bookings ?? 0;
  const openDamageCount = summary?.totals.open_damage_reports ?? 0;

  return (
    <Layout
      activePage={page}
      onNavigate={(p) => setPage(p)}
      overdueCount={overdueCount}
      openDamageCount={openDamageCount}
    >
      {dataError && (
        <div
          role="alert"
          className="mb-5 flex items-center justify-between gap-3 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200"
        >
          <span>{dataError}</span>
          <button
            onClick={() => void loadAll()}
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
          onNavigate={setPage}
          onSelectEquipment={handleSelectEquipment}
        />
      )}

      {page === 'catalog' && (
        <EquipmentCatalogPage
          equipment={equipment}
          departments={departments}
          loading={dataLoading}
          onSelectEquipment={handleSelectEquipment}
          onBookingCreated={() => void loadAll()}
        />
      )}

      {page === 'equipment-detail' && selectedEquipmentId && (
        <EquipmentDetailPage
          equipmentId={selectedEquipmentId}
          onBack={() => setPage('catalog')}
          onChanged={() => void loadAll()}
        />
      )}

      {page === 'my-bookings' && (
        <MyBookingsPage
          bookings={bookings.filter((b) => b.user_id === user.id)}
          loading={dataLoading}
          onSelectEquipment={handleSelectEquipment}
          onChanged={() => void loadAll()}
        />
      )}

      {page === 'tech-desk' && isStaff && (
        <TechnicianDeskPage
          bookings={bookings}
          loading={dataLoading}
          onChanged={() => void loadAll()}
        />
      )}

      {page === 'overdue' && isStaff && (
        <OverduePage bookings={bookings} loading={dataLoading} onChanged={() => void loadAll()} />
      )}

      {page === 'damage-reports' && isStaff && (
        <DamageReportsPage
          reports={damageReports}
          equipment={equipment}
          loading={dataLoading}
          onChanged={() => void loadAll()}
        />
      )}

      {page === 'admin' && user.role === 'admin' && (
        <AdminConsolePage
          departments={departments}
          equipment={equipment}
          onChanged={() => void loadAll()}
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
