import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(here, '..');

const dataDir = path.resolve(serverRoot, process.env.DATA_DIR || 'data');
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
  dbFile: path.join(dataDir, 'allinkopi.db'),
  clientDist: path.resolve(serverRoot, '..', 'client', 'dist'),
};

export const AUTH_COOKIE = 'aik_session';
