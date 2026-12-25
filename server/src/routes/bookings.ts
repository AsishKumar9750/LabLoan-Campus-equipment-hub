import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, requireAuth, requireRole } from '../middleware/auth.js';
import { AppError } from '../lib/errors.js';
import {
  approveBooking,
  cancelBooking,
  checkoutBooking,
  createBooking,
  denyBooking,
  listBookings,
  reissueBooking,
  returnBooking,
} from '../services/bookingService.js';

const router = Router();
router.use(requireAuth);

const createSchema = z.object({
  equipment_id: z.string().min(1),
  purpose: z.string().min(2).max(500),
  start_time: z.string().min(1),
  end_time: z.string().min(1),
});

const approveSchema = z.object({
  notes: z.string().max(1000).optional(),
});

const denySchema = z.object({
  reason: z.string().max(1000).optional(),
});

const returnSchema = z.object({
  return_condition: z.enum(['good', 'minor_wear', 'damaged', 'lost']),
  severity: z.enum(['minor', 'moderate', 'severe', 'lost']).optional(),
  return_notes: z.string().max(1000).optional(),
});

const reissueSchema = z.object({
  new_end_time: z.string().min(1),
  notes: z.string().max(1000).optional(),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const bookings = await listBookings(req.user!, {
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      overdue: req.query.overdue === 'true',
      departmentId: typeof req.query.departmentId === 'string' ? req.query.departmentId : undefined,
      equipmentId: typeof req.query.equipmentId === 'string' ? req.query.equipmentId : undefined,
      userId: typeof req.query.userId === 'string' ? req.query.userId : undefined,
    });
    res.json({ bookings });
  }),
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'Invalid booking fields', parsed.error.flatten());
    const booking = await createBooking(req.user!, parsed.data);
    res.status(201).json({ booking });
  }),
);

router.post(
  '/:id/approve',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const parsed = approveSchema.safeParse(req.body ?? {});
    if (!parsed.success) throw new AppError(400, 'Invalid approval details', parsed.error.flatten());
    const booking = await approveBooking(req.user!, String(req.params.id), parsed.data);
    res.json({ booking });
  }),
);

router.post(
  '/:id/deny',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const parsed = denySchema.safeParse(req.body ?? {});
    if (!parsed.success) throw new AppError(400, 'Invalid denial details', parsed.error.flatten());
    const booking = await denyBooking(req.user!, String(req.params.id), parsed.data);
    res.json({ booking });
  }),
);

router.post(
  '/:id/checkout',
  requireRole('technician', 'admin'),
  asyncHandler(async (req, res) => {
    const booking = await checkoutBooking(req.user!, String(req.params.id));
    res.json({ booking });
  }),
);

router.post(
  '/:id/return',
  requireRole('technician', 'admin'),
  asyncHandler(async (req, res) => {
    const parsed = returnSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'Invalid return details', parsed.error.flatten());
    const result = await returnBooking(req.user!, String(req.params.id), parsed.data);
    res.json(result);
  }),
);

router.post(
  '/:id/reissue',
  requireRole('technician', 'admin'),
  asyncHandler(async (req, res) => {
    const parsed = reissueSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'Invalid reissue details', parsed.error.flatten());
    const booking = await reissueBooking(req.user!, String(req.params.id), parsed.data);
    res.json({ booking });
  }),
);

router.post(
  '/:id/cancel',
  asyncHandler(async (req, res) => {
    const booking = await cancelBooking(req.user!, String(req.params.id));
    res.json({ booking });
  }),
);

export default router;
