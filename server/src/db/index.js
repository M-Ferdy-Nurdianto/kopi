import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { env } from '../env.js';

const here = path.dirname(fileURLToPath(import.meta.url));

/** node:sqlite only accepts null / number / string / bigint / Uint8Array. */
function normalize(params) {
  return params.map((value) => (value === undefined ? null : value));
}

let connection;

export function getDb() {
  if (!connection) {
    fs.mkdirSync(path.dirname(env.dbFile), { recursive: true });
    connection = new DatabaseSync(env.dbFile);
    const schemaPath = fileURLToPath(new URL('./schema.sqlite.sql', import.meta.url));
    if (fs.existsSync(schemaPath)) {
      const schema = fs.readFileSync(schemaPath, 'utf8');
      connection.exec(schema);
    }
  }
  return connection;
}

export function all(sql, params = []) {
  return getDb()
    .prepare(sql)
    .all(...normalize(params))
    .map((row) => ({ ...row }));
}

export function get(sql, params = []) {
  const row = getDb().prepare(sql).get(...normalize(params));
  return row ? { ...row } : undefined;
}

export function run(sql, params = []) {
  return getDb().prepare(sql).run(...normalize(params));
}

export function exec(sql) {
  getDb().exec(sql);
}

export function transaction(callback) {
  const db = getDb();
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = callback();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function isEmpty() {
  const row = get('SELECT COUNT(*) AS total FROM users');
  return !row || Number(row.total) === 0;
}
