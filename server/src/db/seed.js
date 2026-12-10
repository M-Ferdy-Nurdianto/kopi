import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { env } from '../env.js';
import { all, get, isEmpty, run, exec, transaction } from './index.js';
import { jakartaDateKey, jakartaDayStartUtc, JAKARTA_OFFSET_MS } from '../utils/dates.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const iso = (ms) => new Date(ms).toISOString();
const id = () => crypto.randomUUID();

const DEMO_ACCOUNTS = [
  { name: 'Admin All In Kopi', username: 'admin', password: 'Admin123!', role: 'admin' },
  { name: 'Rizky Pratama', username: 'rizky', password: 'Barista123!', role: 'barista' },
  { name: 'Dinda Ayu', username: 'dinda', password: 'Barista123!', role: 'barista' },
];

const MENU_SEED = [
  {
    name: 'Es Kopi Susu Gula Aren',
    category: 'Kopi',
    price: 18000,
    image: 'photo-1461023058943-07fcbe16d735',
    best: true,
    weight: 22,
  },
  {
    name: 'Kopi Pandan',
    category: 'Kopi',
    price: 20000,
    image: 'photo-1514432324607-a09d9b4aefdd',
    best: true,
    weight: 14,
  },
  {
    name: 'Kopi Hitam Tubruk',
    category: 'Kopi',
    price: 12000,
    image: 'photo-1509042239860-f550ce710b93',
    weight: 10,
  },
  {
    name: 'Es Americano',
    category: 'Kopi',
    price: 15000,
    image: 'photo-1495474472287-4d71bcdd2085',
    weight: 11,
  },
  {
    name: 'Cappuccino',
    category: 'Kopi',
    price: 20000,
    image: 'photo-1572442388796-11668a67e53d',
    weight: 9,
  },
  {
    name: 'Es Latte',
    category: 'Kopi',
    price: 22000,
    image: 'photo-1541167760496-1628856ab772',
    weight: 8,
  },
  {
    name: 'Matcha Latte',
    category: 'Non-Kopi',
    price: 23000,
    image: 'photo-1536256263959-770b48d82b0a',
    best: true,
    weight: 8,
  },
  {
    name: 'Es Cokelat',
    category: 'Non-Kopi',
    price: 18000,
    image: 'photo-1517701550927-30cf4ba1dba5',
    weight: 6,
  },
  {
    name: 'Teh Lemon',
    category: 'Non-Kopi',
    price: 13000,
    image: 'photo-1556679343-c7306c1976bc',
    weight: 5,
  },
  {
    name: 'Red Velvet Latte',
    category: 'Non-Kopi',
    price: 22000,
    image: 'photo-1572490122747-3968b75cc699',
    weight: 4,
  },
  {
    name: 'Croissant Butter',
    category: 'Snack',
    price: 15000,
    image: 'photo-1555507036-ab1f4038808a',
    weight: 4,
  },
  {
    name: 'Donat Gula',
    category: 'Snack',
    price: 10000,
    image: 'photo-1551024601-bec78aea704b',
    weight: 3,
  },
];

const VOID_REASONS = [
  'Salah input metode pembayaran.',
  'Pelanggan membatalkan pesanan.',
  'Menu habis setelah order dibuat.',
  'Salah jumlah cup, order diulang.',
];

/** Deterministic PRNG so the demo data is stable between resets. */
function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const imageUrl = (photoId) =>
  `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=900&q=70`;

function resetDatabase() {
  for (const suffix of ['', '-wal', '-shm']) {
    const file = `${env.dbFile}${suffix}`;
    if (fs.existsSync(file)) fs.rmSync(file);
  }
}

export function seedDatabase() {
  const rand = mulberry32(20261210);
  const now = Date.now();
  const nowIso = iso(now);
  const menus = MENU_SEED.map((item) => ({ ...item, id: id() }));
  const menuById = new Map(menus.map((item) => [item.id, item]));

  transaction(() => {
    // ---------------------------------------------------------------- users
    for (const account of DEMO_ACCOUNTS) {
      run(
        `INSERT INTO users (id, name, username, password_hash, role, is_active, created_at)
         VALUES (?, ?, ?, ?, ?, 1, ?)`,
        [id(), account.name, account.username, bcrypt.hashSync(account.password, 10), account.role, nowIso],
      );
    }
    const baristas = all("SELECT id, name FROM users WHERE role = 'barista' ORDER BY name ASC");

    // ---------------------------------------------------------------- menus
    for (const item of menus) {
      run(
        `INSERT INTO menus (id, name, category, price, image_url, is_available, is_best_seller, created_at)
         VALUES (?, ?, ?, ?, ?, 1, ?, ?)`,
        [item.id, item.name, item.category, item.price, imageUrl(item.image), item.best ? 1 : 0, nowIso],
      );
    }

    // ------------------------------------------------------- store settings
    const locations = [
      {
        name: 'Gerbang Utama Universitas',
        address: 'Jl. Pendidikan No. 1, depan gerbang kampus',
        hours: 'Senin – Jumat · 07.00 – 11.00',
      },
      {
        name: 'Taman Kota Selatan',
        address: 'Area jogging track, dekat parkir timur',
        hours: 'Sabtu – Minggu · 06.30 – 12.00',
      },
      {
        name: 'Ruko Sentra Niaga Blok C',
        address: 'Depan minimarket, sebelah kantor pos',
        hours: 'Senin – Sabtu · 15.00 – 21.00',
      },
      {
        name: 'Gedung Serbaguna Kecamatan',
        address: 'Halaman parkir utama (mengikuti jadwal event)',
        hours: 'Sesuai jadwal event',
      },
    ];
    run(
      `INSERT INTO store_settings (id, whatsapp_number, opening_hours, locations_json, updated_at)
       VALUES (1, ?, ?, ?, ?)`,
      ['6281234567890', 'Senin – Minggu · 07.00 – 21.00 WIB', JSON.stringify(locations), nowIso],
    );

    // --------------------------------------------------------------- orders
    const invoices = new Map();
    const nextInvoice = (createdAt) => {
      const key = jakartaDateKey(createdAt);
      const seq = (invoices.get(key) ?? 0) + 1;
      invoices.set(key, seq);
      return `AIK-${key.slice(2).replaceAll('-', '')}-${String(seq).padStart(3, '0')}`;
    };

    const totalWeight = menus.reduce((sum, item) => sum + item.weight, 0);
    const pickMenu = () => {
      let roll = rand() * totalWeight;
      for (const item of menus) {
        roll -= item.weight;
        if (roll <= 0) return item;
      }
      return menus[0];
    };

    const insertOrder = ({ baristaId, createdAt, paymentMethod, items, status, voidReason }) => {
      const orderId = id();
      const total = items.reduce((sum, entry) => sum + entry.subtotal, 0);
      let cashReceived = null;
      let changeAmount = null;
      if (paymentMethod === 'cash' && status === 'success') {
        const roundUp = [0, 2000, 5000, 10000][Math.floor(rand() * 4)];
        cashReceived = rand() < 0.45 ? total : Math.ceil((total + roundUp) / 5000) * 5000;
        changeAmount = cashReceived - total;
      }
      run(
        `INSERT INTO orders (id, invoice_number, barista_id, payment_method, total_amount,
                             cash_received, change_amount, status, void_reason, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          orderId,
          nextInvoice(createdAt),
          baristaId,
          paymentMethod,
          total,
          cashReceived,
          changeAmount,
          status,
          voidReason,
          createdAt,
        ],
      );
      for (const entry of items) {
        run(
          `INSERT INTO order_items (id, order_id, menu_id, menu_name_snapshot, price_snapshot, quantity, subtotal)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            id(),
            orderId,
            entry.menuId,
            menuById.get(entry.menuId).name,
            entry.price,
            entry.quantity,
            entry.subtotal,
          ],
        );
      }
    };

    const randomItems = () => {
      const chosen = new Set();
      const count = 1 + Math.floor(rand() * 3);
      const lines = [];
      for (let tries = 0; lines.length < count && tries < 12; tries += 1) {
        const item = pickMenu();
        if (chosen.has(item.id)) continue;
        chosen.add(item.id);
        const quantity = rand() < 0.78 ? 1 : 1 + Math.floor(rand() * 2);
        lines.push({
          menuId: item.id,
          price: item.price,
          quantity,
          subtotal: item.price * quantity,
        });
      }
      return lines;
    };

    const createDayOrders = (dayStartMs, { live = false } = {}) => {
      const weekday = new Date(dayStartMs + JAKARTA_OFFSET_MS).getUTCDay();
      const isWeekend = weekday === 0 || weekday === 6;
      const isEventDay = rand() < 0.08;
      let count = 4 + Math.floor(rand() * 6) + (isWeekend ? 3 : 0) + (isEventDay ? 8 : 0);
      if (live) count = 10 + Math.floor(rand() * 5);

      for (let index = 0; index < count; index += 1) {
        let createdAtMs;
        if (live) {
          const minutesAgo = 25 + Math.floor(rand() * 330);
          createdAtMs = Math.max(dayStartMs + 15 * 60_000, now - minutesAgo * 60_000);
        } else {
          const hour = 7 + Math.floor(rand() * 14);
          const minute = Math.floor(rand() * 60);
          createdAtMs = dayStartMs + hour * 3_600_000 + minute * 60_000;
        }

        const isVoid = rand() < 0.045;
        insertOrder({
          baristaId: rand() < 0.58 ? baristas[0].id : baristas[1].id,
          createdAt: iso(createdAtMs),
          paymentMethod: rand() < 0.56 ? 'cash' : 'qris',
          items: randomItems(),
          status: isVoid ? 'void' : 'success',
          voidReason: isVoid ? VOID_REASONS[Math.floor(rand() * VOID_REASONS.length)] : null,
        });
      }
    };

    for (let offset = 59; offset >= 0; offset -= 1) {
      const key = jakartaDateKey(iso(now - offset * 86_400_000));
      const startMs = new Date(jakartaDayStartUtc(key)).getTime();
      createDayOrders(startMs, { live: offset === 0 });
    }
  });

  console.log(`[seed] database ready: ${env.dbFile}`);
}

/** Called on boot: only fills the database when it is completely empty. */
export function seedIfEmpty() {
  if (isEmpty()) {
    console.log('[seed] empty database detected, inserting demo data…');
    seedDatabase();
  }
}

const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(here, 'seed.js');
if (invokedDirectly) {
  if (process.argv.includes('--force')) {
    resetDatabase();
  }
  exec('');
  get('SELECT 1');
  seedDatabase();
}
