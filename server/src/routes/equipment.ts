import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, requireAuth, requireRole } from '../middleware/auth.js';
import { AppError } from '../lib/errors.js';
import {
  createEquipment,
  getEquipmentDetail,
  listEquipment,
  updateEquipment,
} from '../services/equipmentService.js';

const router = Router();
router.use(requireAuth);

const createSchema = z.object({
  lab_id: z.string().min(1),
  asset_tag: z.string().min(2).max(40),
  name: z.string().min(2).max(120),
  category: z.enum(['Microcontroller', 'Sensor', 'Camera', 'Optics', 'Robotics', 'Test Gear', 'Other']),
  model: z.string().min(1).max(120),
  serial_number: z.string().min(1).max(120),
  description: z.string().min(1).max(1000),
  status: z.enum(['available', 'maintenance', 'retired']).optional(),
  condition: z.enum(['excellent', 'good', 'minor_wear', 'damaged', 'lost']).optional(),
});

const updateSchema = z.object({
  lab_id: z.string().min(1).optional(),
  name: z.string().min(2).max(120).optional(),
  category: z.enum(['Microcontroller', 'Sensor', 'Camera', 'Optics', 'Robotics', 'Test Gear', 'Other']).optional(),
  model: z.string().min(1).max(120).optional(),
  serial_number: z.string().min(1).max(120).optional(),
  description: z.string().min(1).max(1000).optional(),
  status: z.enum(['available', 'maintenance', 'retired']).optional(),
  condition: z.enum(['excellent', 'good', 'minor_wear', 'damaged', 'lost']).optional(),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const equipment = await listEquipment({
      departmentId: typeof req.query.departmentId === 'string' ? req.query.departmentId : undefined,
      labId: typeof req.query.labId === 'string' ? req.query.labId : undefined,
      category: typeof req.query.category === 'string' ? req.query.category : undefined,
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      q: typeof req.query.q === 'string' ? req.query.q : undefined,
    });
    res.json({ equipment });
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const equipment = await getEquipmentDetail(req.user!, String(req.params.id));
    res.json({ equipment });
  }),
);

router.post(
  '/',
  requireRole('technician', 'admin'),
  asyncHandler(async (req, res) => {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'Invalid equipment fields', parsed.error.flatten());
    const equipment = await createEquipment(req.user!, parsed.data);
    res.status(201).json({ equipment });
  }),
);

router.patch(
  '/:id',
  requireRole('technician', 'admin'),
  asyncHandler(async (req, res) => {
    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'Invalid equipment update fields', parsed.error.flatten());
    const result = await updateEquipment(req.user!, String(req.params.id), parsed.data);
    res.json(result);
  }),
);

export default router;
