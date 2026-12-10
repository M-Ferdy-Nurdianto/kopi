import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(here, '..');

const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const dataDir = isServerless
  ? '/tmp/allinkopi-data'
  : path.resolve(serverRoot, process.env.DATA_DIR || 'data');
const uploadsDir = path.join(dataDir, 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

const secretFile = path.join(dataDir, '.jwt-secret');
let jwtSecret = process.env.JWT_SECRET?.trim();
if (!jwtSecret) {
  if (fs.existsSync(secretFile)) {
    jwtSecret = fs.readFileSync(secretFile, 'utf8').trim();
  }
  if (!jwtSecret) {
    jwtSecret = crypto.randomBytes(48).toString('hex');
    fs.writeFileSync(secretFile, jwtSecret, { mode: 0o600 });
  }
}

export const env = {
  port: Number(process.env.PORT || 4000),
  isProd: process.env.NODE_ENV === 'production',
  jwtSecret,
  dataDir,
  uploadsDir,
  dbFile: process.env.SQLITE_PATH || (isServerless ? '/tmp/allinkopi.db' : path.join(dataDir, 'allinkopi.db')),
  clientDist: path.resolve(serverRoot, '..', 'dist'),
};

export const AUTH_COOKIE = 'aik_session';
