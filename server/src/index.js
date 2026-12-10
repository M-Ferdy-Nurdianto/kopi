import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import fs from 'node:fs';
import path from 'node:path';
import { env } from './env.js';
import { errorHandler, notFound } from './errors.js';
import { seedIfEmpty } from './db/seed.js';
import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import baristaRoutes from './routes/barista.js';
import adminRoutes from './routes/admin.js';

seedIfEmpty();

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

if (!env.isProd) {
  app.use(cors({ origin: true, credentials: true }));
}

// Defence-in-depth against cross-site state changes in production. The session
// cookie is SameSite=Lax already; this also blocks mismatched Origin headers.
app.use((req, res, next) => {
  if (!env.isProd || ['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.headers.origin;
  if (!origin) return next();
  try {
    if (new URL(origin).host !== req.get('host')) {
      return res.status(403).json({ error: { message: 'Permintaan lintas situs ditolak.' } });
    }
  } catch {
    return res.status(403).json({ error: { message: 'Origin tidak valid.' } });
  }
  return next();
});

app.use('/uploads', express.static(env.uploadsDir, { maxAge: '7d', fallthrough: true }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'all-in-kopi-api', time: new Date().toISOString() });
});
app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/barista', baristaRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', (_req, _res, next) => next(notFound('Endpoint tidak ditemukan.')));

if (!process.env.VERCEL && fs.existsSync(env.clientDist)) {
  app.use(express.static(env.clientDist, { index: false, maxAge: '1h' }));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
    return res.sendFile(path.join(env.clientDist, 'index.html'));
  });
}

app.use(errorHandler);

if (!process.env.VERCEL) {
  const server = app.listen(env.port, () => {
    console.log(`[api] All In Kopi listening on http://localhost:${env.port}`);
    console.log(`[api] database: ${env.dbFile}`);
    if (!fs.existsSync(env.clientDist)) {
      console.log('[api] client build not found — run the Vite dev server for the UI.');
    }
  });

  function shutdown(signal) {
    console.log(`[api] ${signal} received, closing server…`);
    server.close(() => process.exit(0));
  }
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

export default app;
