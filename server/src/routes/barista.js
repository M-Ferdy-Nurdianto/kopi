import crypto from 'node:crypto';
import { Router } from 'express';
import { all, get, run, transaction } from '../db/index.js';
import { requireAuth } from '../auth.js';
import { ah, badRequest, forbidden, notFound, unauthorized } from '../errors.js';
import { menuCategoryMap, buildReport, loadOrdersWithItems, getOrderWithItems } from '../services/report.js';
import { createOrderSchema, voidOrderSchema } from '../utils/validation.js';
import { invoicePrefix, isJakartaToday, jakartaDayRange } from '../utils/dates.js';
import { menu as mapMenu, order as mapOrder } from '../mappers.js';

const router = Router();
router.use(requireAuth, (req, res, next) => {
  if (req.user.role !== 'barista') return next(forbidden('Halaman ini khusus barista.'));
  return next();
});

router.get(
  '/today',
  ah(async (req, res) => {
    const range = jakartaDayRange();
    const rows = loadOrdersWithItems({ from: range.start, to: range.end, baristaId: req.user.id });
    const report = buildReport({
      orders: rows,
      baristas: [{ id: req.user.id, name: req.user.name }],
      categoryByMenuId: menuCategoryMap(),
    });

    res.json({
      date: range.dateKey,
      timezone: 'Asia/Jakarta',
      stats: report.summary,
      orders: rows.map((row) => mapOrder(row, row.items)),
    });
  }),
);

router.get(
  '/menus',
  ah(async (_req, res) => {
    const rows = all('SELECT * FROM menus WHERE is_available = 1 ORDER BY category ASC, name ASC');
    res.json({ menus: rows.map(mapMenu) });
  }),
);

router.post(
  '/orders',
  ah(async (req, res) => {
    const payload = createOrderSchema.parse(req.body);

    // Merge duplicate lines so the receipt never shows the same menu twice.
    const quantities = new Map();
    for (const item of payload.items) {
      quantities.set(item.menuId, Math.min(99, (quantities.get(item.menuId) ?? 0) + item.quantity));
    }

    const menuIds = [...quantities.keys()];
    const placeholders = menuIds.map(() => '?').join(', ');
    const menuRows = menuIds.length
      ? all(`SELECT * FROM menus WHERE id IN (${placeholders})`, menuIds)
      : [];
    const menuById = new Map(menuRows.map((row) => [row.id, row]));

    if (menuRows.length !== menuIds.length) {
      throw badRequest('Ada menu di keranjang yang sudah tidak tersedia.');
    }

    const lines = menuIds.map((menuId) => {
      const row = menuById.get(menuId);
      if (!row.is_available) throw badRequest(`Menu "${row.name}" sedang habis.`);
      const quantity = quantities.get(menuId);
      const price = Number(row.price);
      return { menuId, name: row.name, price, quantity, subtotal: price * quantity };
    });

    const total = lines.reduce((sum, line) => sum + line.subtotal, 0);
    let cashReceived = null;
    let changeAmount = null;
    if (payload.paymentMethod === 'cash' && payload.cashReceived != null) {
      if (payload.cashReceived < total) {
        throw badRequest('Uang diterima kurang dari total order.');
      }
      cashReceived = payload.cashReceived;
      changeAmount = cashReceived - total;
    }

    const prefix = invoicePrefix();
    let orderId = null;

    for (let attempt = 0; attempt < 5 && !orderId; attempt += 1) {
      const countRow = get('SELECT COUNT(*) AS total FROM orders WHERE invoice_number LIKE ?', [`${prefix}%`]);
      const invoiceNumber = `${prefix}-${String(Number(countRow?.total ?? 0) + 1 + attempt).padStart(3, '0')}`;
      const candidateId = crypto.randomUUID();
      try {
        transaction(() => {
          run(
            `INSERT INTO orders (id, invoice_number, barista_id, payment_method, total_amount,
                                 cash_received, change_amount, status, void_reason, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'success', NULL, ?)`,
            [
              candidateId,
              invoiceNumber,
              req.user.id,
              payload.paymentMethod,
              total,
              cashReceived,
              changeAmount,
              new Date().toISOString(),
            ],
          );
          for (const line of lines) {
            run(
              `INSERT INTO order_items (id, order_id, menu_id, menu_name_snapshot, price_snapshot, quantity, subtotal)
               VALUES (?, ?, ?, ?, ?, ?, ?)`,
              [crypto.randomUUID(), candidateId, line.menuId, line.name, line.price, line.quantity, line.subtotal],
            );
          }
        });
        orderId = candidateId;
      } catch (error) {
        if (!String(error?.message ?? '').includes('UNIQUE') || attempt === 4) throw error;
      }
    }

    if (!orderId) throw new Error('Gagal membuat nomor invoice.');
    res.status(201).json({ order: getOrderWithItems(orderId) });
  }),
);

router.post(
  '/orders/:id/void',
  ah(async (req, res) => {
    if (!req.user) throw unauthorized();
    const { reason } = voidOrderSchema.parse(req.body);
    const row = get('SELECT * FROM orders WHERE id = ?', [req.params.id]);
    if (!row) throw notFound('Transaksi tidak ditemukan.');
    if (row.barista_id !== req.user.id) throw forbidden('Kamu hanya bisa membatalkan transaksi milikmu sendiri.');
    if (row.status === 'void') throw badRequest('Transaksi ini sudah dibatalkan.');
    if (!isJakartaToday(row.created_at)) {
      throw badRequest('Transaksi dari hari sebelumnya tidak bisa dibatalkan.');
    }

    run("UPDATE orders SET status = 'void', void_reason = ? WHERE id = ?", [reason, row.id]);
    res.json({ order: getOrderWithItems(row.id) });
  }),
);

export default router;
