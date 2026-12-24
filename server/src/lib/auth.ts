import crypto from 'node:crypto';

export type Role = 'student' | 'technician' | 'admin';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  department_id: string | null;
  student_id: string | null;
}

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable must be set in production');
}
const TOKEN_SECRET = process.env.JWT_SECRET || 'labloan-dev-secret-change-in-prod';
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const expected = Buffer.from(keyHex, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function signToken(user: AuthUser): string {
  const payload = {
    user,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyToken(token: string): AuthUser | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', TOKEN_SECRET).update(body).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as {
      user: AuthUser;
      exp: number;
    };
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    if (!parsed.user?.id || !parsed.user?.email || !parsed.user?.role) return null;
    return parsed.user;
  } catch {
    return null;
  }
}

export function canManageLab(user: AuthUser, labDepartmentId: string): boolean {
  if (user.role === 'admin') return true;
  if (user.role === 'technician') {
    return user.department_id === null || user.department_id === labDepartmentId;
  }
  return false;
}
