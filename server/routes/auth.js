import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db/connection.js';
import { ok, fail, asyncHandler } from '../utils/http.js';
import { signToken } from '../middleware/auth.js';

const router = Router();

const DEMO_MAP = {
  admin: { phone: '01000000000', password: '123456' },
  seller: { phone: '01000000001', password: '123456' },
  customer: { phone: '01000000005', password: '123456' },
};

function safeUser(row) {
  if (!row) return null;
  return { id: row.id, name: row.name, phone: row.phone, role: row.role };
}

router.post('/login', asyncHandler(async (req, res) => {
  const { phone, password } = req.body || {};
  if (!phone || !password) {
    return fail(res, 400, 'يرجى إدخال رقم الموبايل وكلمة المرور.', 'VALIDATION');
  }
  const user = db.prepare('SELECT * FROM users WHERE phone = ?').get(String(phone).trim());
  if (!user) {
    return fail(res, 401, 'رقم الموبايل أو كلمة المرور غير صحيحة.', 'INVALID_CREDENTIALS');
  }
  const match = await bcrypt.compare(String(password), user.password_hash);
  if (!match) {
    return fail(res, 401, 'رقم الموبايل أو كلمة المرور غير صحيحة.', 'INVALID_CREDENTIALS');
  }
  const token = signToken({ id: user.id, role: user.role, name: user.name });
  return ok(res, { token, user: safeUser(user) });
}));

router.post('/demo', asyncHandler(async (req, res) => {
  const role = String((req.body || {}).role || 'customer');
  const demo = DEMO_MAP[role];
  if (!demo) return fail(res, 400, 'نوع الحساب التجريبي غير معروف.', 'VALIDATION');
  const user = db.prepare('SELECT * FROM users WHERE phone = ?').get(demo.phone);
  if (!user) return fail(res, 404, 'الحساب التجريبي غير متاح حالياً.', 'NOT_FOUND');
  const token = signToken({ id: user.id, role: user.role, name: user.name });
  return ok(res, { token, user: safeUser(user) });
}));

export default router;
