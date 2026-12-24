import { Router } from 'express';
import { z } from 'zod';
import { Department, User } from '../db/models.js';
import { hashPassword, signToken, verifyPassword } from '../lib/auth.js';
import { AppError } from '../lib/errors.js';
import { asyncHandler, requireAuth } from '../middleware/auth.js';

const router = Router();

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
  portal: z.enum(['member', 'admin']).optional(),
});

const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  password: z.string().min(6).max(128),
  student_id: z.string().trim().max(40).optional(),
});

async function formatUser(u: {
  _id: unknown;
  name: string;
  email: string;
  role: 'student' | 'technician' | 'admin';
  departmentId?: unknown;
  studentId?: string | null;
}) {
  let department_name: string | null = null;
  const deptId = u.departmentId ? String(u.departmentId) : null;
  if (deptId) {
    const dept = await Department.findById(deptId).lean();
    department_name = dept?.name ?? null;
  }
  return {
    id: String(u._id),
    name: u.name,
    email: u.email,
    role: u.role,
    department_id: deptId,
    department_name,
    student_id: u.studentId ?? null,
  };
}

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'Valid email and password are required');

    const user = await User.findOne({ email: parsed.data.email.toLowerCase() }).lean();
    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      throw new AppError(401, 'Invalid email or password');
    }

    if (parsed.data.portal === 'admin' && user.role !== 'admin') {
      throw new AppError(
        403,
        'This account does not have admin access. Switch to the Student & Lab Tech tab to sign in.',
      );
    }
    if (parsed.data.portal === 'member' && user.role === 'admin') {
      throw new AppError(
        403,
        'Admin accounts must sign in using the Admin Console tab.',
      );
    }

    const dto = await formatUser(user);
    const token = signToken({
      id: dto.id,
      name: dto.name,
      email: dto.email,
      role: dto.role,
      department_id: dto.department_id,
      student_id: dto.student_id,
    });
    res.json({ token, user: dto });
  }),
);

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'Invalid registration details', parsed.error.flatten());

    const email = parsed.data.email.toLowerCase();
    const exists = await User.findOne({ email }).lean();
    if (exists) throw new AppError(409, 'Email is already registered');

    const user = await User.create({
      name: parsed.data.name.trim(),
      email,
      passwordHash: hashPassword(parsed.data.password),
      role: 'student',
      departmentId: null,
      studentId: parsed.data.student_id?.trim() || null,
    });

    const dto = await formatUser(user);
    const token = signToken({
      id: dto.id,
      name: dto.name,
      email: dto.email,
      role: dto.role,
      department_id: dto.department_id,
      student_id: dto.student_id,
    });
    res.status(201).json({ token, user: dto });
  }),
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user!.id).lean();
    if (!user) throw new AppError(404, 'User not found');
    res.json({ user: await formatUser(user) });
  }),
);

export default router;
