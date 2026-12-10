PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  username      TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('admin', 'barista')),
  is_active     INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at    TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS users_username_unique ON users (LOWER(username));

CREATE TABLE IF NOT EXISTS menus (
  id             TEXT PRIMARY KEY,
  name           TEXT NOT NULL,
  category       TEXT NOT NULL,
  price          INTEGER NOT NULL CHECK (price >= 0),
  image_url      TEXT,
  is_available   INTEGER NOT NULL DEFAULT 1 CHECK (is_available IN (0, 1)),
  is_best_seller INTEGER NOT NULL DEFAULT 0 CHECK (is_best_seller IN (0, 1)),
  created_at     TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id             TEXT PRIMARY KEY,
  invoice_number TEXT NOT NULL UNIQUE,
  barista_id     TEXT NOT NULL REFERENCES users (id),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('cash', 'qris')),
  total_amount   INTEGER NOT NULL CHECK (total_amount >= 0),
  cash_received  INTEGER,
  change_amount  INTEGER,
  status         TEXT NOT NULL DEFAULT 'success' CHECK (status IN ('success', 'void')),
  void_reason    TEXT,
  created_at     TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS orders_created_at_idx ON orders (created_at);
CREATE INDEX IF NOT EXISTS orders_barista_idx ON orders (barista_id, created_at);

CREATE TABLE IF NOT EXISTS order_items (
  id                 TEXT PRIMARY KEY,
  order_id           TEXT NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  menu_id            TEXT REFERENCES menus (id) ON DELETE SET NULL,
  menu_name_snapshot TEXT NOT NULL,
  price_snapshot     INTEGER NOT NULL CHECK (price_snapshot >= 0),
  quantity           INTEGER NOT NULL CHECK (quantity > 0),
  subtotal           INTEGER NOT NULL CHECK (subtotal >= 0)
);

CREATE INDEX IF NOT EXISTS order_items_order_idx ON order_items (order_id);
CREATE INDEX IF NOT EXISTS order_items_menu_idx ON order_items (menu_id);

CREATE TABLE IF NOT EXISTS store_settings (
  id              INTEGER PRIMARY KEY CHECK (id = 1),
  whatsapp_number TEXT NOT NULL,
  opening_hours   TEXT NOT NULL DEFAULT '',
  locations_json  TEXT NOT NULL DEFAULT '[]',
  updated_at      TEXT NOT NULL
);
