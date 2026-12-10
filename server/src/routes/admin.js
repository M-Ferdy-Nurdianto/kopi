import { Router } from 'express';
import crypto from 'node:crypto';
import multer from 'multer';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { all, get, run } from '../db/index.js';
import { requireAuth, requireRole } from '../auth.js';
import { env } from '../env.js';
import { ah, badRequest, notFound } from '../errors.js';
import { menu as mapMenu, publicUser, storeSettings } from '../mappers.js';
import { buildExportReport, buildReport, listOrders, loadOrdersWithItems, menuCategoryMap } from '../services/report.js';
import { buildWorkbookBuffer } from '../services/excel.js';
import {
  idSchema,
  isoDateSchema,
  menuSchema,
  nameSchema,
  normalizeWhatsapp,
  passwordSchema,
  storeSettingsSchema,
  usernameSchema,
} from '../utils/validation.js';
import { jakartaDayRange } from '../utils/dates.js';

const router = Router();
router.use(requireAuth, requireRole('admin'));

// ------------------------------------------------------------------- helpers
function readRange(req, { required = false } = {}) {
  if (required && (!req.query.from || !req.query.to)) {
    throw badRequest('Parameter from dan to wajib diisi.');
  }
  let { from, to } = req.query;
  if (!from || !to) {
    const today = jakartaDayRange();
    from = today.start;
    to = today.end;
  } else {
    isoDateSchema.parse(from);
    isoDateSchema.parse(to);
    if (Date.parse(from) >= Date.parse(to)) {
      throw badRequest('Tanggal mulai harus lebih awal dari tanggal selesai.');
    }
  }
  return { from, to };
}

function readFilters(req, range) {
  const paymentMethod = req.query.paymentMethod || undefined;
  if (paymentMethod && !['cash', 'qris'].includes(paymentMethod)) {
    throw badRequest('Metode pembayaran tidak valid.');
  }
  const baristaId = req.query.baristaId ? idSchema.parse(req.query.baristaId) : undefined;
  return { ...range, baristaId, paymentMethod };
}

const uploadExtensions = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, env.uploadsDir),
    filename: (_req, file, callback) =>
      callback(null, `${crypto.randomUUID()}${uploadExtensions[file.mimetype] ?? '.jpg'}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (!uploadExtensions[file.mimetype]) {
      return callback(badRequest('Format gambar harus JPG, PNG, atau WEBP.'));
    }
    return callback(null, true);
  },
});

// ---------------------------------------------------------------- dashboards
router.get(
  '/overview',
  ah(async (req, res) => {
    const range = readRange(req);
    const filters = readFilters(req, range);
    const report = buildExportReport(filters);
    res.json({
      range: { from: range.from, to: range.to },
      summary: report.summary,
      trend: report.trend,
      perBarista: report.perBarista,
      topMenus: report.perMenu.slice(0, 5),
      recent: report.orders.slice(0, 6),
    });
  }),
);

router.get(
  '/analytics/menus',
  ah(async (req, res) => {
    const range = readRange(req);
    const filters = readFilters(req, range);
    const report = buildExportReport(filters);
    res.json({
      range: { from: range.from, to: range.to },
      summary: report.summary,
      menus: report.perMenu,
    });
  }),
);

// ------------------------------------------------------------------- orders
router.get(
  '/orders',
  ah(async (req, res) => {
    const range = readRange(req);
    const filters = readFilters(req, range);
    const status = req.query.status || undefined;
    if (status && !['success', 'void'].includes(status)) {
      throw badRequest('Status transaksi tidak valid.');
    }
    const result = listOrders({
      ...filters,
      status,
      limit: req.query.limit,
      offset: req.query.offset,
    });
    res.json(result);
  }),
);

// -------------------------------------------------------------------- menus
router.get(
  '/menus',
  ah(async (_req, res) => {
    const rows = all('SELECT * FROM menus ORDER BY is_available DESC, category ASC, name ASC');
    res.json({ menus: rows.map(mapMenu) });
  }),
);

router.post(
  '/menus',
  ah(async (req, res) => {
    const data = menuSchema.parse(req.body);
    const id = crypto.randomUUID();
    run(
      `INSERT INTO menus (id, name, category, price, image_url, is_available, is_best_seller, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        data.name,
        data.category,
        data.price,
        data.imageUrl || null,
        data.isAvailable ? 1 : 0,
        data.isBestSeller ? 1 : 0,
        new Date().toISOString(),
      ],
    );
    res.status(201).json({ menu: mapMenu(get('SELECT * FROM menus WHERE id = ?', [id])) });
  }),
);

router.put(
  '/menus/:id',
  ah(async (req, res) => {
    const id = idSchema.parse(req.params.id);
    const existing = get('SELECT * FROM menus WHERE id = ?', [id]);
    if (!existing) throw notFound('Menu tidak ditemukan.');
    const data = menuSchema.parse(req.body);
    run(
      `UPDATE menus SET name = ?, category = ?, price = ?, image_url = ?,
                        is_available = ?, is_best_seller = ?
        WHERE id = ?`,
      [
        data.name,
        data.category,
        data.price,
        data.imageUrl || null,
        data.isAvailable ? 1 : 0,
        data.isBestSeller ? 1 : 0,
        id,
      ],
    );
    res.json({ menu: mapMenu(get('SELECT * FROM menus WHERE id = ?', [id])) });
  }),
);

router.delete(
  '/menus/:id',
  ah(async (req, res) => {
    const id = idSchema.parse(req.params.id);
    const existing = get('SELECT * FROM menus WHERE id = ?', [id]);
    if (!existing) throw notFound('Menu tidak ditemukan.');
    run('DELETE FROM menus WHERE id = ?', [id]);
    res.json({ ok: true });
  }),
);

router.post(
  '/uploads',
  upload.single('image'),
  ah(async (req, res) => {
    if (!req.file) throw badRequest('Pilih file gambar terlebih dahulu.');
    res.status(201).json({ url: `/uploads/${req.file.filename}` });
  }),
);

// ----------------------------------------------------------------- baristas
const baristaCreateSchema = z.object({
  name: nameSchema,
  username: usernameSchema,
  password: passwordSchema,
});
const baristaUpdateSchema = z.object({ name: nameSchema, username: usernameSchema });
const resetPasswordSchema = z.object({ password: passwordSchema });
const statusSchema = z.object({ isActive: z.boolean() });

router.get(
  '/baristas',
  ah(async (_req, res) => {
    const rows = all("SELECT * FROM users WHERE role = 'barista' ORDER BY created_at ASC");
    const range = jakartaDayRange();
    const report = buildReport({
      orders: loadOrdersWithItems({ from: range.start, to: range.end }),
      baristas: rows.map((row) => ({ id: row.id, name: row.name })),
      categoryByMenuId: menuCategoryMap(),
    });
    const statsById = new Map(report.perBarista.map((entry) => [entry.baristaId, entry]));
    res.json({
      baristas: rows.map((row) => {
        const stats = statsById.get(row.id);
        return {
          ...publicUser(row),
          today: {
            orders: stats?.orders ?? 0,
            cups: stats?.cups ?? 0,
            revenue: stats?.revenue ?? 0,
          },
        };
      }),
    });
  }),
);

router.post(
  '/baristas',
  ah(async (req, res) => {
    const data = baristaCreateSchema.parse(req.body);
    const duplicate = get('SELECT id FROM users WHERE LOWER(username) = LOWER(?)', [data.username]);
    if (duplicate) throw badRequest('Username sudah dipakai. Pilih username lain.');
    const id = crypto.randomUUID();
    run(
      `INSERT INTO users (id, name, username, password_hash, role, is_active, created_at)
       VALUES (?, ?, ?, ?, 'barista', 1, ?)`,
      [id, data.name, data.username, await bcrypt.hash(data.password, 10), new Date().toISOString()],
    );
    res.status(201).json({ barista: publicUser(get('SELECT * FROM users WHERE id = ?', [id])) });
  }),
);

router.put(
  '/baristas/:id',
  ah(async (req, res) => {
    const id = idSchema.parse(req.params.id);
    const existing = get("SELECT * FROM users WHERE id = ? AND role = 'barista'", [id]);
    if (!existing) throw notFound('Barista tidak ditemukan.');
    const data = baristaUpdateSchema.parse(req.body);
    const duplicate = get('SELECT id FROM users WHERE LOWER(username) = LOWER(?) AND id <> ?', [
      data.username,
      id,
    ]);
    if (duplicate) throw badRequest('Username sudah dipakai. Pilih username lain.');
    run('UPDATE users SET name = ?, username = ? WHERE id = ?', [data.name, data.username, id]);
    res.json({ barista: publicUser(get('SELECT * FROM users WHERE id = ?', [id])) });
  }),
);

router.post(
  '/baristas/:id/reset-password',
  ah(async (req, res) => {
    const id = idSchema.parse(req.params.id);
    const existing = get("SELECT * FROM users WHERE id = ? AND role = 'barista'", [id]);
    if (!existing) throw notFound('Barista tidak ditemukan.');
    const { password } = resetPasswordSchema.parse(req.body);
    run('UPDATE users SET password_hash = ? WHERE id = ?', [await bcrypt.hash(password, 10), id]);
    res.json({ ok: true });
  }),
);

router.patch(
  '/baristas/:id/status',
  ah(async (req, res) => {
    const id = idSchema.parse(req.params.id);
    const existing = get("SELECT * FROM users WHERE id = ? AND role = 'barista'", [id]);
    if (!existing) throw notFound('Barista tidak ditemukan.');
    const { isActive } = statusSchema.parse(req.body);
    run('UPDATE users SET is_active = ? WHERE id = ?', [isActive ? 1 : 0, id]);
    res.json({ barista: publicUser(get('SELECT * FROM users WHERE id = ?', [id])) });
  }),
);

// ------------------------------------------------------------------ settings
router.get(
  '/settings',
  ah(async (_req, res) => {
    res.json({ settings: storeSettings(get('SELECT * FROM store_settings WHERE id = 1')) });
  }),
);

router.put(
  '/settings',
  ah(async (req, res) => {
    const data = storeSettingsSchema.parse(req.body);
    run(
      `UPDATE store_settings
          SET whatsapp_number = ?, opening_hours = ?, locations_json = ?, updated_at = ?
        WHERE id = 1`,
      [
        normalizeWhatsapp(data.whatsappNumber),
        data.openingHours,
        JSON.stringify(data.locations),
        new Date().toISOString(),
      ],
    );
    res.json({ settings: storeSettings(get('SELECT * FROM store_settings WHERE id = 1')) });
  }),
);

// ------------------------------------------------------------------- reports
router.get(
  '/reports/data',
  ah(async (req, res) => {
    const range = readRange(req, { required: true });
    res.json({ report: buildExportReport(readFilters(req, range)) });
  }),
);

router.get(
  '/reports/excel',
  ah(async (req, res) => {
    const range = readRange(req, { required: true });
    const report = buildExportReport(readFilters(req, range));
    const buffer = await buildWorkbookBuffer(report);
    const filename = `Laporan-AllInKopi-${range.from.slice(0, 10)}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(Buffer.from(buffer));
  }),
);

export default router;
