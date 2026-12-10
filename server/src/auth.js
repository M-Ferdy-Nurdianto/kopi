import jwt from 'jsonwebtoken';
import { env, AUTH_COOKIE } from './env.js';
import { get } from './db/index.js';
import { unauthorized, forbidden } from './errors.js';
import { publicUser } from './mappers.js';

export const SESSION_TTL_SECONDS = 12 * 60 * 60;

export function signSession(user) {
  return jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, { expiresIn: SESSION_TTL_SECONDS });
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProd,
    path: '/',
    maxAge: SESSION_TTL_SECONDS * 1000,
  };
}

function readToken(req) {
  const cookieToken = req.cookies?.[AUTH_COOKIE];
  if (cookieToken) return cookieToken;
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7);
  return null;
}

export function requireAuth(req, _res, next) {
  const token = readToken(req);
  if (!token) return next(unauthorized('Silakan masuk terlebih dahulu.'));

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    return next(unauthorized());
  }

  const row = get('SELECT * FROM users WHERE id = ?', [payload.sub]);
  if (!row) return next(unauthorized());
  if (!row.is_active) return next(forbidden('Akun ini sedang dinonaktifkan. Hubungi admin.'));

  req.user = publicUser(row);
  return next();
}

/** Like requireAuth, but silently continues as a guest when no valid session exists. */
export function optionalAuth(req, _res, next) {
  const token = readToken(req);
  if (!token) return next();

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    const row = get('SELECT * FROM users WHERE id = ?', [payload.sub]);
    if (row && row.is_active) req.user = publicUser(row);
  } catch {
    // Ignore expired/invalid sessions; the client treats this as logged out.
  }
  return next();
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) return next(unauthorized());
    if (!roles.includes(req.user.role)) return next(forbidden());
    return next();
  };
}
