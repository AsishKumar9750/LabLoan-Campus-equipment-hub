import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { StatusBadge } from '../src/components/StatusBadge';
import { BookingModal } from '../src/components/BookingModal';
import { EquipmentCatalogPage } from '../src/pages/EquipmentCatalogPage';
import type { Department, Equipment } from '../src/types';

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
  it('renders readable labels for overdue and checked_out statuses', () => {
    render(
      <div>
        <StatusBadge status="overdue" label="Overdue 4h" />
        <StatusBadge status="checked_out" />
        <StatusBadge status="at_risk" />
      </div>,
    );
    expect(screen.getByText('Overdue 4h')).toBeInTheDocument();
    expect(screen.getByText('Checked Out')).toBeInTheDocument();
    expect(screen.getByText('At Risk')).toBeInTheDocument();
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
    fireEvent.click(screen.getByRole('button', { name: /Confirm Booking/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Time slot overlaps an existing booking');
    });
  });
});
