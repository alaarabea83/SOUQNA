import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { migrate } from './db/schema.js';
import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import { fail } from './utils/http.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const app = express();
const PORT = Number(process.env.PORT || 3000);

migrate();

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.use('/api/auth', authRoutes);
app.use('/api', publicRoutes);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, name: 'souqna', status: 'running' });
});

// static seed and uploads
app.use('/seed', express.static(path.join(root, 'client/public/seed')));
app.use('/uploads', express.static(path.join(root, 'uploads')));

const clientDist = path.join(root, 'client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use((req, res) => {
  return fail(res, 404, 'المسار المطلوب غير موجود.', 'NOT_FOUND');
});

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error(err);
  const message = err?.type === 'entity.parse.failed'
    ? 'تعذّر قراءة البيانات المرسلة. يرجى المحاولة مرة أخرى.'
    : 'عذراً، حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.';
  return fail(res, 500, message, 'SERVER_ERROR');
});

app.listen(PORT, () => {
  console.log(`Souqna server running on http://localhost:${PORT}`);
});
