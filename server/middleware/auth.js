import jwt from 'jsonwebtoken';
import { fail } from '../utils/http.js';

const SECRET = process.env.JWT_SECRET || 'souqna-dev-secret-change-me';

export function signToken(payload) {
  return jwt.sign(payload, SECRET, { expiresIn: '30d' });
}

export function authOptional(req, _res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next();
  try {
    req.user = jwt.verify(token, SECRET);
  } catch {
    // ignore invalid token for optional auth
  }
  next();
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return fail(res, 401, 'يرجى تسجيل الدخول للمتابعة.', 'UNAUTHORIZED');
  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch {
    return fail(res, 401, 'انتهت الجلسة، يرجى تسجيل الدخول مرة أخرى.', 'INVALID_TOKEN');
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return fail(res, 403, 'لا تملك صلاحية الوصول إلى هذه الصفحة.', 'FORBIDDEN');
    }
    next();
  };
}
