import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { get } from '../db/index.js';
import { publicUser } from '../mappers.js';
import { ApiError, ah, unauthorized } from '../errors.js';
import { AUTH_COOKIE } from '../env.js';
import { SESSION_TTL_SECONDS, sessionCookieOptions, signSession, optionalAuth } from '../auth.js';
import { usernameSchema, passwordSchema } from '../utils/validation.js';

const router = Router();

const loginSchema = z.object({
  username: usernameSchema,
  password: passwordSchema,
});

/** Small in-memory brute-force guard, scoped per IP + username. */
const attempts = new Map();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 8;

function throttle(req, username) {
  const key = `${req.ip}|${username.toLowerCase()}`;
  const now = Date.now();
  const current = attempts.get(key);
  if (!current || current.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return;
  }
  current.count += 1;
  if (current.count > MAX_ATTEMPTS) {
    throw new ApiError(429, 'Terlalu banyak percobaan masuk. Coba lagi dalam 10 menit.');
  }
}

function clearThrottle(req, username) {
  attempts.delete(`${req.ip}|${username.toLowerCase()}`);
}

router.post(
  '/login',
  ah(async (req, res) => {
    const data = loginSchema.parse(req.body);
    throttle(req, data.username);

    const row = get('SELECT * FROM users WHERE LOWER(username) = LOWER(?)', [data.username]);
    const passwordOk = row ? await bcrypt.compare(data.password, row.password_hash) : false;

    if (!row || !passwordOk) {
      throw unauthorized('Username atau password salah.');
    }
    if (!row.is_active) {
      throw new ApiError(403, 'Akun ini sedang dinonaktifkan. Hubungi admin All In Kopi.');
    }

    clearThrottle(req, data.username);
    const user = publicUser(row);
    res.cookie(AUTH_COOKIE, signSession(user), sessionCookieOptions());
    res.json({ user, expiresIn: SESSION_TTL_SECONDS });
  }),
);

router.post('/logout', (req, res) => {
  res.clearCookie(AUTH_COOKIE, { ...sessionCookieOptions(), maxAge: undefined });
  res.json({ ok: true });
});

router.get('/me', optionalAuth, (req, res) => {
  res.json({ user: req.user ?? null });
});

export default router;
