import { all, get } from '../db/index.js';
import { order as mapOrder, orderItem as mapOrderItem } from '../mappers.js';
import { jakartaDateKey, jakartaLabel } from '../utils/dates.js';

const METHOD_LABEL = { cash: 'Cash', qris: 'QRIS' };

export function formatJakartaDateTime(iso) {
  const formatted = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(iso));
  return `${formatted.replace('.', ':')} WIB`;
}

function buildWhere({ from, to, baristaId, paymentMethod, status }) {
  const clauses = [];
  const params = [];
  if (from) {
    clauses.push('o.created_at >= ?');
    params.push(from);
  }
  if (to) {
    clauses.push('o.created_at < ?');
    params.push(to);
  }
  if (baristaId) {
    clauses.push('o.barista_id = ?');
    params.push(baristaId);
  }
  if (paymentMethod) {
    clauses.push('o.payment_method = ?');
    params.push(paymentMethod);
  }
  if (status) {
    clauses.push('o.status = ?');
    params.push(status);
  }
  return { sql: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '', params };
}

export function listOrders(filters) {
  const { sql, params } = buildWhere(filters);
  const limit = Math.min(Math.max(Number(filters.limit) || 100, 1), 500);
  const offset = Math.max(Number(filters.offset) || 0, 0);

  const totalRow = get(`SELECT COUNT(*) AS total FROM orders o ${sql}`, params);
  const rows = all(
    `SELECT o.*, u.name AS barista_name
       FROM orders o
       JOIN users u ON u.id = o.barista_id
       ${sql}
      ORDER BY o.created_at DESC
      LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );
  const withItems = attachItems(rows);
  return { total: Number(totalRow?.total ?? 0), orders: withItems.map((row) => mapOrder(row, row.items)) };
}

export function loadOrdersWithItems(filters) {
  const { sql, params } = buildWhere(filters);
  const rows = all(
    `SELECT o.*, u.name AS barista_name
       FROM orders o
       JOIN users u ON u.id = o.barista_id
       ${sql}
      ORDER BY o.created_at DESC`,
    params,
  );
  return attachItems(rows);
}

export function getOrderWithItems(orderId) {
  const row = get(
    `SELECT o.*, u.name AS barista_name
       FROM orders o JOIN users u ON u.id = o.barista_id
      WHERE o.id = ?`,
    [orderId],
  );
  if (!row) return null;
  const [withItems] = attachItems([row]);
  return mapOrder(withItems, withItems.items);
}

function attachItems(rows) {
  if (!rows.length) return [];
  const ids = rows.map((row) => row.id);
  const itemsByOrder = new Map();
  for (let index = 0; index < ids.length; index += 400) {
    const chunk = ids.slice(index, index + 400);
    const placeholders = chunk.map(() => '?').join(', ');
    const items = all(
      `SELECT * FROM order_items WHERE order_id IN (${placeholders}) ORDER BY rowid ASC`,
      chunk,
    );
    for (const item of items) {
      const mapped = mapOrderItem(item);
      if (!itemsByOrder.has(item.order_id)) itemsByOrder.set(item.order_id, []);
      itemsByOrder.get(item.order_id).push(mapped);
    }
  }
  return rows.map((row) => ({ ...row, items: itemsByOrder.get(row.id) ?? [] }));
}

export function menuCategoryMap() {
  const map = new Map();
  for (const row of all('SELECT id, category FROM menus')) map.set(row.id, row.category);
  return map;
}

/**
 * Aggregates a set of orders (with items) into every figure the dashboards and
 * report exports need. Only `success` orders contribute to financial totals.
 */
export function buildReport({ orders, baristas = [], categoryByMenuId = new Map() }) {
  const success = orders.filter((entry) => entry.status === 'success');
  const voids = orders.filter((entry) => entry.status === 'void');

  const summary = {
    successCount: success.length,
    voidCount: voids.length,
    cups: 0,
    cash: 0,
    qris: 0,
    revenue: 0,
    voidAmount: voids.reduce((sum, entry) => sum + Number(entry.total_amount), 0),
    cashOrders: 0,
    qrisOrders: 0,
  };

  const perBarista = new Map();
  for (const barista of baristas) {
    perBarista.set(barista.id, {
      baristaId: barista.id,
      name: barista.name,
      orders: 0,
      cups: 0,
      cash: 0,
      qris: 0,
      revenue: 0,
      voids: 0,
    });
  }

  const perMenu = new Map();
  const trend = new Map();

  const ensureBarista = (entry) => {
    const key = entry.barista_id;
    if (!perBarista.has(key)) {
      perBarista.set(key, {
        baristaId: key,
        name: entry.barista_name ?? 'Tanpa nama',
        orders: 0,
        cups: 0,
        cash: 0,
        qris: 0,
        revenue: 0,
        voids: 0,
      });
    }
    return perBarista.get(key);
  };

  for (const entry of orders) {
    const barista = ensureBarista(entry);
    const cupCount = entry.items.reduce((sum, item) => sum + item.quantity, 0);
    const dayKey = jakartaDateKey(entry.created_at);
    if (!trend.has(dayKey)) {
      trend.set(dayKey, { date: dayKey, revenue: 0, cups: 0, orders: 0, voids: 0 });
    }
    const day = trend.get(dayKey);

    if (entry.status === 'void') {
      barista.voids += 1;
      day.voids += 1;
      continue;
    }

    const amount = Number(entry.total_amount);
    barista.orders += 1;
    barista.cups += cupCount;
    barista.revenue += amount;
    if (entry.payment_method === 'cash') barista.cash += amount;
    else barista.qris += amount;

    day.revenue += amount;
    day.cups += cupCount;
    day.orders += 1;

    summary.cups += cupCount;
    summary.revenue += amount;
    if (entry.payment_method === 'cash') {
      summary.cash += amount;
      summary.cashOrders += 1;
    } else {
      summary.qris += amount;
      summary.qrisOrders += 1;
    }

    for (const item of entry.items) {
      const key = item.menuId || `snapshot:${item.menuName}`;
      if (!perMenu.has(key)) {
        perMenu.set(key, {
          menuId: item.menuId ?? null,
          name: item.menuName,
          category: (item.menuId && categoryByMenuId.get(item.menuId)) || 'Lainnya',
          cups: 0,
          revenue: 0,
        });
      }
      const menu = perMenu.get(key);
      menu.cups += item.quantity;
      menu.revenue += item.subtotal;
    }
  }

  const menuRows = [...perMenu.values()]
    .map((entry) => ({
      ...entry,
      revenueShare: summary.revenue ? (entry.revenue / summary.revenue) * 100 : 0,
      cupShare: summary.cups ? (entry.cups / summary.cups) * 100 : 0,
    }))
    .sort((a, b) => b.cups - a.cups || b.revenue - a.revenue);

  const baristaRows = [...perBarista.values()].sort((a, b) => b.revenue - a.revenue || a.name.localeCompare(b.name));

  const trendRows = [...trend.values()].sort((a, b) => a.date.localeCompare(b.date));

  return {
    summary,
    perBarista: baristaRows,
    perMenu: menuRows,
    trend: trendRows,
  };
}

/**
 * Single source of truth for the Admin dashboard and both export formats:
 * aggregates plus a fully mapped, chronologically descending transaction log.
 */
export function buildExportReport({ from, to, baristaId, paymentMethod } = {}) {
  const rows = loadOrdersWithItems({ from, to, baristaId, paymentMethod });
  const baristas = all("SELECT id, name FROM users WHERE role = 'barista' ORDER BY name ASC");
  const report = buildReport({ orders: rows, baristas, categoryByMenuId: menuCategoryMap() });

  const selectedBarista = baristaId ? baristas.find((entry) => entry.id === baristaId) ?? null : null;
  const endLabel = jakartaLabel(new Date(new Date(to).getTime() - 1).toISOString());
  const startLabel = jakartaLabel(from);

  return {
    ...report,
    orders: rows.map((row) => ({
      ...mapOrder(row, row.items),
      createdAtLabel: formatJakartaDateTime(row.created_at),
    })),
    meta: {
      from,
      to,
      periodLabel: startLabel === endLabel ? startLabel : `${startLabel} – ${endLabel}`,
      baristaId: baristaId ?? null,
      baristaName: selectedBarista?.name ?? null,
      paymentMethod: paymentMethod ?? null,
      paymentLabel: paymentMethod ? METHOD_LABEL[paymentMethod] : 'Semua metode',
      printedAt: formatJakartaDateTime(new Date().toISOString()),
    },
  };
}
