import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, requireAuth, requireRole } from '../middleware/auth.js';
import { AppError } from '../lib/errors.js';
import {
  createDamageReport,
  listDamageReports,
  updateDamageReport,
} from '../services/damageReportService.js';

const router = Router();
router.use(requireAuth, requireRole('technician', 'admin'));

const createSchema = z.object({
  equipment_id: z.string().min(1),
  severity: z.enum(['minor', 'moderate', 'severe', 'lost']),
  description: z.string().min(3).max(1000),
  quarantine: z.boolean().optional(),
  booking_id: z.string().optional(),
});

const updateSchema = z.object({
  status: z.enum(['open', 'in_repair', 'resolved']),
  resolution_notes: z.string().max(1000).optional(),
  restore_equipment: z.boolean().optional(),
  restored_condition: z.enum(['excellent', 'good', 'minor_wear']).optional(),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const damage_reports = await listDamageReports(req.user!, {
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
    });
    res.json({ damage_reports });
  }),
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'Invalid damage report fields', parsed.error.flatten());
    const damage_report = await createDamageReport(req.user!, parsed.data);
    res.status(201).json({ damage_report });
  }),
);

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'Invalid damage report update', parsed.error.flatten());
    const damage_report = await updateDamageReport(req.user!, String(req.params.id), parsed.data);
    res.json({ damage_report });
  }),
);

export default router;
