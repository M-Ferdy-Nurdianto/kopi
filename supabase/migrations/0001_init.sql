-- All In Kopi — PostgreSQL / Supabase schema
-- ----------------------------------------------------------------------------
-- Reference migration for running All In Kopi on Supabase (or any Postgres).
--
-- The bundled Express server uses SQLite (node:sqlite) for a zero-config demo.
-- This file mirrors the same data model for a production deployment:
--   * the API server connects with the service role / a direct Postgres role,
--     which bypasses Row Level Security, and owns all authentication logic;
--   * anonymous visitors (the public landing page) can only read available
--     menus and the store settings row;
--   * nothing else is exposed directly to anon/authenticated clients.
--
-- Timestamps are stored as timestamptz. The app writes ISO-8601 UTC strings,
-- which Postgres parses natively. Money is stored as integer rupiah.

create extension if not exists "pgcrypto";
create extension if not exists "citext";

-- ---------------------------------------------------------------------------
-- Staff accounts (admin + barista). Passwords are bcrypt hashes owned by the
-- Express API; Supabase Auth is intentionally not used so the API stays the
-- single source of truth for sessions.
-- ---------------------------------------------------------------------------
create table if not exists public.users (
  id            uuid primary key default gen_random_uuid(),
  name          text        not null check (length(trim(name)) > 0),
  username      citext      not null unique,
  password_hash text        not null,
  role          text        not null check (role in ('admin', 'barista')),
  is_active     boolean     not null default true,
  created_at    timestamptz not null default now()
);

comment on table public.users is 'Staff accounts for the All In Kopi POS and admin dashboard.';

-- ---------------------------------------------------------------------------
-- Menu catalog.
-- ---------------------------------------------------------------------------
create table if not exists public.menus (
  id             uuid primary key default gen_random_uuid(),
  name           text        not null check (length(trim(name)) > 0),
  category       text        not null check (length(trim(category)) > 0),
  price          integer     not null check (price >= 0),
  image_url      text,
  is_available   boolean     not null default true,
  is_best_seller boolean     not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists menus_category_idx on public.menus (category);
create index if not exists menus_available_idx on public.menus (is_available) where is_available;

-- ---------------------------------------------------------------------------
-- Orders. menu_name_snapshot / price_snapshot on order_items keep historical
-- receipts immutable when a menu is renamed, repriced, or deleted.
-- ---------------------------------------------------------------------------
create table if not exists public.orders (
  id             uuid primary key default gen_random_uuid(),
  invoice_number text        not null unique,
  barista_id     uuid        not null references public.users (id) on delete restrict,
  payment_method text        not null check (payment_method in ('cash', 'qris')),
  total_amount   integer     not null check (total_amount >= 0),
  cash_received  integer     check (cash_received is null or cash_received >= 0),
  change_amount  integer     check (change_amount is null or change_amount >= 0),
  status         text        not null default 'success' check (status in ('success', 'void')),
  void_reason    text,
  created_at     timestamptz not null default now(),
  constraint orders_void_reason_check check (status <> 'void' or length(trim(void_reason)) > 0)
);

create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_barista_idx on public.orders (barista_id, created_at desc);
create index if not exists orders_status_idx on public.orders (status, created_at desc);

create table if not exists public.order_items (
  id                 uuid primary key default gen_random_uuid(),
  order_id           uuid    not null references public.orders (id) on delete cascade,
  menu_id            uuid    references public.menus (id) on delete set null,
  menu_name_snapshot text    not null,
  price_snapshot     integer not null check (price_snapshot >= 0),
  quantity           integer not null check (quantity > 0),
  subtotal           integer not null check (subtotal >= 0)
);

create index if not exists order_items_order_idx on public.order_items (order_id);
create index if not exists order_items_menu_idx on public.order_items (menu_id);

-- ---------------------------------------------------------------------------
-- Single-row landing-page settings (whatsapp number, opening hours, locations).
-- ---------------------------------------------------------------------------
create table if not exists public.store_settings (
  id              integer primary key default 1 check (id = 1),
  whatsapp_number text        not null default '',
  opening_hours   text        not null default '',
  locations_json  jsonb       not null default '[]'::jsonb,
  updated_at      timestamptz not null default now()
);

insert into public.store_settings (id, whatsapp_number, opening_hours, locations_json)
values (1, '', '', '[]'::jsonb)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- updated_at helper
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists menus_touch_updated_at on public.menus;
create trigger menus_touch_updated_at
  before update on public.menus
  for each row execute function public.touch_updated_at();

drop trigger if exists store_settings_touch_updated_at on public.store_settings;
create trigger store_settings_touch_updated_at
  before update on public.store_settings
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- The API server uses the service role key, which bypasses RLS. Everything
-- below only governs direct access from anon / authenticated clients.
-- ---------------------------------------------------------------------------
alter table public.users          enable row level security;
alter table public.menus          enable row level security;
alter table public.orders         enable row level security;
alter table public.order_items    enable row level security;
alter table public.store_settings enable row level security;

-- Public landing page: only menus that are currently available.
drop policy if exists "Public can read available menus" on public.menus;
create policy "Public can read available menus"
  on public.menus
  for select
  to anon, authenticated
  using (is_available);

-- Public landing page: store settings are public content.
drop policy if exists "Public can read store settings" on public.store_settings;
create policy "Public can read store settings"
  on public.store_settings
  for select
  to anon, authenticated
  using (true);

-- No anon/authenticated policies exist for users, orders, or order_items:
-- staff data and financial records stay private. Use the service role from
-- the API server (or a trusted server-side function) for all reads/writes.

-- ---------------------------------------------------------------------------
-- Storage bucket for menu images uploaded from the admin dashboard.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('menu-images', 'menu-images', true)
on conflict (id) do nothing;

drop policy if exists "Public can view menu images" on storage.objects;
create policy "Public can view menu images"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'menu-images');

-- Writes are performed by the API server with the service role, which
-- bypasses storage policies. If you upload directly from the browser with a
-- user session instead, add a policy allowing authenticated staff to insert.

-- ---------------------------------------------------------------------------
-- Optional: seed an initial admin. Generate the bcrypt hash with:
--   node -e "console.log(require('bcryptjs').hashSync('Admin123!', 12))"
-- then uncomment and replace the hash. Change the password after first login.
-- ---------------------------------------------------------------------------
-- insert into public.users (name, username, password_hash, role)
-- values ('Admin All In Kopi', 'admin', '<bcrypt-hash>', 'admin')
-- on conflict (username) do nothing;
