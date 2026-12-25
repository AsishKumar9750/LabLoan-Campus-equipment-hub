import type { NextFunction, Request, Response } from 'express';
import { User } from '../db/models.js';
import { verifyToken, type AuthUser, type Role } from '../lib/auth.js';
import { AppError } from '../lib/errors.js';

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    void fn(req, res, next).catch(next);
  };
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return next(new AppError(401, 'Authentication required'));
  }
  const token = header.slice('Bearer '.length).trim();
  const tokenUser = verifyToken(token);
  if (!tokenUser) {
    return next(new AppError(401, 'Invalid or expired token'));
  }

  try {
    const dbUser = await User.findById(tokenUser.id)
      .select('_id name email role departmentId studentId')
      .lean();
    if (!dbUser) {
      return next(new AppError(401, 'Account no longer exists'));
    }
    req.user = {
      id: String(dbUser._id),
      name: dbUser.name,
      email: dbUser.email,
      role: dbUser.role as Role,
      department_id: dbUser.departmentId ? String(dbUser.departmentId) : null,
      student_id: dbUser.studentId ?? null,
    };
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) return next(new AppError(401, 'Authentication required'));
    if (!roles.includes(req.user.role)) {
      return next(new AppError(403, 'Insufficient permissions'));
    }
    next();
  };
}
