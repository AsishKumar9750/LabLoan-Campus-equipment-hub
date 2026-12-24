import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, requireAuth, requireRole } from '../middleware/auth.js';
import { AppError } from '../lib/errors.js';
import { createDepartment, createLab, listDepartmentsWithLabs } from '../services/equipmentService.js';

const router = Router();
router.use(requireAuth);

const deptSchema = z.object({
  code: z.string().min(2).max(12),
  name: z.string().min(2).max(120),
  building: z.string().min(1).max(120),
});

const labSchema = z.object({
  name: z.string().min(2).max(120),
  room_number: z.string().min(1).max(40),
});

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const departments = await listDepartmentsWithLabs();
    res.json({ departments });
  }),
);

router.post(
  '/',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const parsed = deptSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'Invalid department fields');
    const department = await createDepartment(req.user!, parsed.data);
    res.status(201).json({ department });
  }),
);

router.post(
  '/:id/labs',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const parsed = labSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'Invalid lab fields');
    const lab = await createLab(req.user!, String(req.params.id), parsed.data);
    res.status(201).json({ lab });
  }),
);

export default router;
