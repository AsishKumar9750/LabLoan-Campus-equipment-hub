import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { StatusBadge } from '../src/components/StatusBadge';
import { BookingModal } from '../src/components/BookingModal';
import { ReissueModal } from '../src/components/ReissueModal';
import { OverduePage } from '../src/pages/OverduePage';
import { LoginPage } from '../src/pages/LoginPage';
import { AdminConsolePage } from '../src/pages/AdminConsolePage';
import { TechnicianDeskPage } from '../src/pages/TechnicianDeskPage';
import { AuthProvider } from '../src/context/AuthContext';
import { EquipmentCatalogPage } from '../src/pages/EquipmentCatalogPage';
import type { Booking, Department, Equipment } from '../src/types';

const sampleEquipment: Equipment[] = [
  {
    id: 'eq-1',
    lab_id: 'lab-1',
    lab_name: 'Embedded Systems Lab',
    lab_room: 'B-204',
    department_id: 'dept-ece',
    department_code: 'ECE',
    department_name: 'Electronics & Comm',
    asset_tag: 'ECE-RPI-001',
    name: 'Raspberry Pi 5 Kit',
    category: 'Microcontroller',
    model: 'RPi 5 8GB',
    serial_number: 'SN-101',
    description: '8GB SBC with case and power supply',
    status: 'available',
    condition: 'excellent',
    image_url: null,
  },
  {
    id: 'eq-2',
    lab_id: 'lab-2',
    lab_name: 'Optics Lab',
    lab_room: 'D-302',
    department_id: 'dept-phy',
    department_code: 'PHY',
    department_name: 'Physics & Media',
    asset_tag: 'PHY-CAM-001',
    name: 'Sony Alpha Camera',
    category: 'Camera',
    model: 'A7 IV',
    serial_number: 'SN-202',
    description: 'Mirrorless camera for lab capture',
    status: 'maintenance',
    condition: 'damaged',
    image_url: null,
  },
];

const sampleDepts: Department[] = [
  {
    id: 'dept-ece',
    code: 'ECE',
    name: 'Electronics & Comm',
    building: 'Block B',
    labs: [{ id: 'lab-1', department_id: 'dept-ece', name: 'Embedded Systems Lab', room_number: 'B-204' }],
  },
  {
    id: 'dept-phy',
    code: 'PHY',
    name: 'Physics & Media',
    building: 'Block D',
    labs: [{ id: 'lab-2', department_id: 'dept-phy', name: 'Optics Lab', room_number: 'D-302' }],
  },
];

beforeEach(() => {
  vi.restoreAllMocks();
});

describe('StatusBadge', () => {
  it('renders readable labels for overdue, checked_out, pending, confirmed, and rejected statuses', () => {
    render(
      <div>
        <StatusBadge status="overdue" label="Overdue 4h" />
        <StatusBadge status="checked_out" />
        <StatusBadge status="at_risk" />
        <StatusBadge status="pending" />
        <StatusBadge status="confirmed" />
        <StatusBadge status="rejected" />
      </div>,
    );
    expect(screen.getByText('Overdue 4h')).toBeInTheDocument();
    expect(screen.getByText('Checked Out')).toBeInTheDocument();
    expect(screen.getByText('At Risk')).toBeInTheDocument();
    expect(screen.getByText('Pending Approval')).toBeInTheDocument();
    expect(screen.getByText('Approved')).toBeInTheDocument();
    expect(screen.getByText('Denied')).toBeInTheDocument();
  });
});

describe('EquipmentCatalogPage', () => {
  it('filters instruments by search query and department', () => {
    render(
      <EquipmentCatalogPage
        equipment={sampleEquipment}
        departments={sampleDepts}
        loading={false}
        onSelectEquipment={vi.fn()}
        onBookingCreated={vi.fn()}
      />,
    );

    expect(screen.getByText('Raspberry Pi 5 Kit')).toBeInTheDocument();
    expect(screen.getByText('Sony Alpha Camera')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/Search Raspberry Pi/i), {
      target: { value: 'Raspberry' },
    });
    expect(screen.getByText('Raspberry Pi 5 Kit')).toBeInTheDocument();
    expect(screen.queryByText('Sony Alpha Camera')).not.toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/Search Raspberry Pi/i), {
      target: { value: '' },
    });
    fireEvent.change(screen.getByLabelText('Filter by department'), {
      target: { value: 'dept-phy' },
    });
    expect(screen.queryByText('Raspberry Pi 5 Kit')).not.toBeInTheDocument();
    expect(screen.getByText('Sony Alpha Camera')).toBeInTheDocument();
  });

  it('disables Book button for instruments under maintenance', () => {
    render(
      <EquipmentCatalogPage
        equipment={[sampleEquipment[1]]}
        departments={sampleDepts}
        loading={false}
        onSelectEquipment={vi.fn()}
        onBookingCreated={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: 'Book' })).toBeDisabled();
  });
});

describe('BookingModal', () => {
  it('surfaces 409 overlap error messages inline', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 409,
        json: async () => ({ error: 'Time slot overlaps an existing booking' }),
      }),
    );

    render(<BookingModal equipment={sampleEquipment[0]} onClose={vi.fn()} onBooked={vi.fn()} />);
    fireEvent.change(screen.getByPlaceholderText(/CS 301 IoT/i), {
      target: { value: 'Sensor calibration test' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Submit Request/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Time slot overlaps an existing booking');
    });
  });
});

const overdueBooking: Booking = {
  id: 'b-overdue-1',
  equipment_id: 'eq-1',
  equipment_name: 'Raspberry Pi 5 Kit',
  asset_tag: 'ECE-RPI-001',
  department_code: 'ECE',
  lab_name: 'Embedded Systems Lab',
  lab_room: 'B-204',
  user_id: 'u-1',
  user_name: 'Alice Student',
  user_email: 'alice@labloan.edu',
  student_id: 'STU-2026-041',
  purpose: 'IoT test',
  start_time: new Date(Date.now() - 12 * 3600_000).toISOString(),
  end_time: new Date(Date.now() - 4 * 3600_000).toISOString(),
  status: 'checked_out',
  is_overdue: true,
  overdue_hours: 4,
  at_risk: false,
  checked_out_at: new Date(Date.now() - 12 * 3600_000).toISOString(),
  checked_out_by: 'u-tech',
  returned_at: null,
  returned_by: null,
  return_condition: null,
  return_notes: null,
  reissued_count: 1,
  created_at: new Date(Date.now() - 12 * 3600_000).toISOString(),
};

describe('OverduePage & ReissueModal', () => {
  it('shows Reissue and Return actions and KPI summary for overdue bookings', () => {
    render(<OverduePage bookings={[overdueBooking]} onChanged={vi.fn()} />);
    expect(screen.getByText('Total Overdue')).toBeInTheDocument();
    expect(screen.getAllByText('4 hrs')).toHaveLength(2);
    expect(screen.getByText('Reissued ×1')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reissue/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Return/i })).toBeInTheDocument();
  });

  it('surfaces 409 conflict alerts inline inside ReissueModal', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 409,
        json: async () => ({ error: 'Cannot reissue: conflicts with another booking' }),
      }),
    );

    render(
      <ReissueModal booking={overdueBooking} onClose={vi.fn()} onReissued={vi.fn()} />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Confirm Reissue/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Cannot reissue: conflicts with another booking');
    });
  });
});

describe('LoginPage', () => {
  it('renders separate Student / Lab Tech and Admin Console portals with dummy credentials', () => {
    render(
      <AuthProvider>
        <LoginPage />
      </AuthProvider>,
    );

    const memberTab = screen.getByRole('tab', { name: /Student & Lab Tech/i });
    const adminTab = screen.getByRole('tab', { name: /Admin Console/i });
    expect(memberTab).toHaveAttribute('aria-selected', 'true');
    expect(adminTab).toHaveAttribute('aria-selected', 'false');

    // Member portal lists student & tech demo accounts, not admin
    expect(screen.getByText(/alice@labloan\.edu/)).toBeInTheDocument();
    expect(screen.getByText(/tech\.ece@labloan\.edu/)).toBeInTheDocument();
    expect(screen.queryByText(/admin@labloan\.edu/)).not.toBeInTheDocument();

    // Switch to Admin portal
    fireEvent.click(adminTab);
    expect(adminTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText(/admin@labloan\.edu/)).toBeInTheDocument();
    expect(screen.queryByText(/alice@labloan\.edu/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Student sign up/i })).not.toBeInTheDocument();
  });

  it('clears credentials when switching to Student sign up and toggles password visibility', () => {
    render(
      <AuthProvider>
        <LoginPage />
      </AuthProvider>,
    );

    const emailInput = screen.getByLabelText(/Email address/i) as HTMLInputElement;
    const pwInput = screen.getByLabelText('Password') as HTMLInputElement;
    expect(pwInput.type).toBe('password');

    fireEvent.click(screen.getByRole('button', { name: /Show password/i }));
    expect(pwInput.type).toBe('text');

    fireEvent.click(screen.getByRole('button', { name: /Student sign up/i }));
    expect(emailInput.value).toBe('');
    expect(pwInput.value).toBe('');
    expect(pwInput.type).toBe('password');
  });
});

const pendingBooking: Booking = {
  ...overdueBooking,
  id: 'b-pending-1',
  equipment_id: 'eq-1',
  equipment_name: 'Raspberry Pi 5 Kit',
  status: 'pending',
  is_overdue: false,
  overdue_hours: 0,
  at_risk: false,
  checked_out_at: null,
  checked_out_by: null,
  start_time: new Date(Date.now() + 2 * 3600_000).toISOString(),
  end_time: new Date(Date.now() + 6 * 3600_000).toISOString(),
};

const confirmedBooking: Booking = {
  ...pendingBooking,
  id: 'b-confirmed-1',
  equipment_id: 'eq-2',
  equipment_name: 'Sony Alpha Camera',
  asset_tag: 'PHY-CAM-001',
  department_code: 'PHY',
  lab_name: 'Optics Lab',
  status: 'confirmed',
  at_risk: false,
};

describe('AdminConsolePage Approvals tab', () => {
  it('renders Approve and Deny actions for pending bookings', () => {
    render(
      <AdminConsolePage
        departments={sampleDepts}
        equipment={sampleEquipment}
        bookings={[pendingBooking]}
        initialTab="approvals"
        onChanged={vi.fn()}
      />,
    );

    expect(screen.getByText('Raspberry Pi 5 Kit')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Approve$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Deny$/i })).toBeInTheDocument();
  });
});

describe('TechnicianDeskPage approval gating', () => {
  it('disables checkout for pending bookings and enables it for confirmed bookings', () => {
    render(
      <AuthProvider>
        <TechnicianDeskPage
          bookings={[pendingBooking, confirmedBooking]}
          loading={false}
          onChanged={vi.fn()}
        />
      </AuthProvider>,
    );

    expect(screen.getByText('Approved — Ready to Issue')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Awaiting Admin Approval' })).toBeInTheDocument();

    const checkOutBtn = screen.getByRole('button', { name: /^Check Out$/i });
    const gatedBtn = screen.getByRole('button', { name: /^Awaiting Admin Approval$/i });

    expect(checkOutBtn).toBeEnabled();
    expect(gatedBtn).toBeDisabled();
  });
});
