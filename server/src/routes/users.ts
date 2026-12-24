import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Department, User } from '../db/models.js';
import { AppError } from '../lib/errors.js';
import { asyncHandler, requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireRole('admin'));

const roleSchema = z.object({
  role: z.enum(['student', 'technician', 'admin']),
  department_id: z.string().nullable().optional(),
});

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const [users, depts] = await Promise.all([
      User.find().sort({ name: 1 }).lean(),
      Department.find().lean(),
    ]);
    const deptMap = new Map(depts.map((d) => [String(d._id), d.name]));

    res.json({
      users: users.map((u) => ({
        id: String(u._id),
        name: u.name,
        email: u.email,
        role: u.role,
        department_id: u.departmentId ? String(u.departmentId) : null,
        department_name: u.departmentId ? deptMap.get(String(u.departmentId)) ?? null : null,
        student_id: u.studentId ?? null,
      })),
    });
  }),
);

router.patch(
  '/:id/role',
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) throw new AppError(400, 'Invalid user id');
    const parsed = roleSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'Invalid role update');

    const user = await User.findById(id);
    if (!user) throw new AppError(404, 'User not found');

    if (parsed.data.department_id) {
      if (!mongoose.Types.ObjectId.isValid(parsed.data.department_id)) {
        throw new AppError(400, 'Invalid department_id');
      }
      const dept = await Department.findById(parsed.data.department_id).lean();
      if (!dept) throw new AppError(404, 'Department not found');
      user.departmentId = dept._id;
    } else if (parsed.data.department_id === null) {
      user.departmentId = null;
    }

    user.role = parsed.data.role;
    await user.save();

    res.json({
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        department_id: user.departmentId ? String(user.departmentId) : null,
        student_id: user.studentId ?? null,
      },
    });
  }),
);

export default router;
