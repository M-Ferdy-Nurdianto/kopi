# All In Kopi ☕

Platform web untuk **mobile coffee cart All In Kopi** — satu aplikasi untuk tiga kebutuhan:

1. **Landing page publik** (`/`) — katalog menu yang tersedia, titik mangkal + jam buka, dan CTA WhatsApp untuk pesanan event.
2. **Kasir barista** (`/barista`) — POS satu layar untuk order harian: ringkasan setoran, grid menu, keranjang, checkout cash/QRIS, dan void ber-alasan.
3. **Dashboard admin** (`/admin`) — KPI penjualan, analitik menu populer, monitoring transaksi, CRUD menu & barista, pengaturan konten landing, dan export laporan Excel/PDF.

> Tagline: `#ALLINDULUBIARNGEJALANINYAALLOUT`

---

## Stack

| Layer | Teknologi |
| --- | --- |
| Frontend | React 18 · Vite 6 · TypeScript (strict) · Tailwind CSS · React Router · Recharts · Lucide |
| Backend | Node.js ≥ 22.5 · Express · Zod · JWT (httpOnly cookie) · bcrypt |
| Database | **SQLite** via `node:sqlite` (zero-config, default) |
| Export | ExcelJS (server, 4 sheet) · jsPDF + jspdf-autotable (client, A4 landscape) |
| Produksi (opsional) | PostgreSQL / Supabase — skema & RLS di `supabase/migrations/0001_init.sql` |

---

## Mulai cepat

Prasyarat: **Node.js ≥ 22.5** (dipakai `node:sqlite`) dan npm.

### Windows — klik dua kali

| File | Fungsi |
| --- | --- |
| `start.bat` | Mode lokal siap pakai. Cek dependensi, build client, lalu jalankan API yang sekaligus menyajikan UI di **http://localhost:4000**. |
| `dev.bat` | Mode pengembangan dengan hot reload: API `:4000` + Vite `:5173`. |

Kedua file mengecek dependensi dan memasangnya otomatis bila folder `node_modules` belum ada. Tutup jendela **All In Kopi API** (dan **All In Kopi Web** pada mode dev) untuk menghentikan aplikasi.

### Semua platform — terminal

```bash
# dari root repo
npm run setup     # install root + server + client
npm run dev       # API :4000 + Vite :5173 sekaligus
```

Buka **http://localhost:5173**. Database SQLite dibuat otomatis di `server/data/allinkopi.db` dan diisi data demo pada run pertama.

### Akun demo

| Peran | Username | Password |
| --- | --- | --- |
| Admin | `admin` | `Admin123!` |
| Barista | `rizky` | `Barista123!` |
| Barista | `dinda` | `Barista123!` |

Ganti password akun demo sebelum deploy produksi.

### Perintah lain

```bash
npm run dev:server   # hanya API (node --watch)
npm run dev:client   # hanya Vite
npm run seed         # reset database ke data demo (destruktif)
npm run build        # typecheck + build client ke client/dist
npm start            # jalankan API produksi (sekalian serve client/dist)
```

Di Windows PowerShell gunakan `npm.cmd` bila `npm` diblokir execution policy.

---

## Struktur proyek

```
.
├── start.bat                  # launcher Windows: mode lokal (port 4000)
├── dev.bat                    # launcher Windows: mode dev + hot reload
├── README.md
├── client/                    # React + Vite + TypeScript
│   ├── src/
│   │   ├── components/
│   │   │   ├── admin/         # Overview, Analytics, Transactions, Menus, Baristas, Settings, Export
│   │   │   ├── barista/       # MenuGrid, CartBar, CheckoutModal, TodayHistory, VoidModal
│   │   │   ├── common/        # Button, Field, Modal, Badge, Switch, Spinner, MenuImage, …
│   │   │   └── landing/       # Hero, MenuCatalog, LocationList, EventCTA, Footer
│   │   ├── contexts/          # AuthContext, ToastContext
│   │   ├── lib/               # api client, format helpers, exportPdf
│   │   ├── pages/             # LandingPage, LoginPage, BaristaPage, AdminPage
│   │   └── types/             # tipe API bersama
│   └── dist/                  # hasil build (dipakai server produksi)
│
├── server/                    # Express API (ESM, JavaScript)
│   ├── src/
│   │   ├── db/                # schema SQLite, koneksi, seed deterministik
│   │   ├── routes/            # auth, public, barista, admin
│   │   ├── services/          # report builder, Excel generator
│   │   └── utils/             # tanggal WIB, validasi Zod
│   └── data/                  # DB, uploads, JWT secret, log (gitignored)
│
└── supabase/
    └── migrations/0001_init.sql   # skema PostgreSQL + RLS + bucket storage
```

---

## Environment variables

Salin `server/.env.example` → `server/.env` bila perlu:

| Variabel | Default | Keterangan |
| --- | --- | --- |
| `PORT` | `4000` | Port API |
| `NODE_ENV` | — | `production` mengaktifkan cookie `Secure`, menonaktifkan CORS dev, dan cek same-origin |
| `DATA_DIR` | `server/data` | Lokasi DB, upload, JWT secret — arahkan ke volume persisten saat deploy |
| `JWT_SECRET` | auto | Bila kosong, secret acak dibuat sekali di `DATA_DIR/.jwt-secret` |

---

## Alur bisnis penting

- **Hari bisnis = Asia/Jakarta (UTC+7).** Timestamp disimpan ISO UTC; “hari ini” dihitung dengan offset WIB di server.
- **Invoice** berformat `AIK-YYMMDD-NNN`, dibuat di dalam transaksi `BEGIN IMMEDIATE` dengan retry bila bentrok.
- **Checkout** mendukung cash (dengan kalkulator uang diterima + quick amount) dan QRIS (dikonfirmasi manual, tanpa gambar QR).
- **Void** hanya oleh barista pemilik order, hanya untuk transaksi hari ini, wajib alasan, dan hanya sekali. Order void tetap tampil di riwayat & audit admin tetapi tidak dihitung ke omzet/cup.
- **Snapshot menu** (`menu_name_snapshot`, `price_snapshot`) disimpan per item agar struk & laporan historis tidak berubah saat menu diedit/dihapus.
- **Barista tidak bisa dihapus** (riwayat tetap utuh) — hanya bisa dinonaktifkan atau direset password-nya.
- **Landing page** hanya menampilkan menu `is_available`, diurutkan best seller lalu kategori.

---

## Export laporan

Filter: periode **Harian / Mingguan / Bulanan / Tahunan / Custom**, cakupan **Semua barista / per barista**, dan metode **Semua / Cash / QRIS**.

**Excel** (`.xlsx`, 4 sheet, lebar kolom otomatis):

1. `Ringkasan` — header periode, ringkasan finansial, tren.
2. `Rekap Barista` — order, cup, cash, QRIS, omzet per barista (mode semua barista).
3. `Rekap Menu` — cup, omzet, dan kontribusi % per menu.
4. `Log Transaksi` — seluruh transaksi detail, termasuk void + alasannya.

**PDF** (A4 landscape, dibuat di browser): kop biru, ringkasan KPI, rekap barista, rekap menu, dan log transaksi dengan penanda `SUKSES` / `VOID`.

---

## API ringkas

Semua endpoint di bawah `/api`. Autentikasi memakai cookie session httpOnly (`aik_session`, SameSite=Lax, 12 jam).

| Method | Endpoint | Akses |
| --- | --- | --- |
| POST | `/auth/login`, `/auth/logout` | publik |
| GET | `/auth/me` | publik (mengembalikan `user: null` bila belum login) |
| GET | `/public/home`, `/public/menus` | publik |
| GET | `/barista/today` | barista |
| GET/POST | `/barista/orders` | barista |
| POST | `/barista/orders/:id/void` | barista (pemilik order) |
| GET | `/admin/overview`, `/admin/analytics/menus` | admin |
| GET | `/admin/orders` | admin |
| GET/POST/PUT/DELETE | `/admin/menus`, `/admin/uploads` | admin |
| GET/POST/PUT/PATCH | `/admin/baristas` (+ reset password, status) | admin |
| GET/PUT | `/admin/settings` | admin |
| GET | `/admin/reports/data`, `/admin/reports/excel` | admin |

---

## SQLite vs Supabase (penting & jujur)

Repo ini **berjalan dengan SQLite** agar bisa langsung dijalankan tanpa setup database. Semua fitur demo diuji pada SQLite.

Untuk produksi berskala lebih besar, `supabase/migrations/0001_init.sql` menyediakan padanan skema PostgreSQL lengkap: tabel, constraint, index, trigger `updated_at`, **Row Level Security**, dan bucket storage `menu-images`.

Yang perlu diketahui:

- Server Express saat ini memakai adapter SQLite (`server/src/db/index.js`), belum ada adapter Postgres. Untuk pindah ke Supabase, buat adapter baru dengan antarmuka `all/get/run/exec/transaction` yang setara (mis. memakai `pg`), lalu arahkan koneksi ke database Supabase dengan **service role** (bypass RLS).
- RLS pada migration melindungi akses langsung dari client: anon hanya bisa membaca menu yang tersedia dan pengaturan toko. Tabel staf, order, dan item tidak diekspos.
- Autentikasi tetap milik API (bcrypt + JWT), bukan Supabase Auth — sesi dan hak akses konsisten di kedua mode.

---

## Deploy produksi

1. `npm run build` untuk menghasilkan `client/dist`.
2. Set `NODE_ENV=production`, `JWT_SECRET`, dan `DATA_DIR` ke volume persisten.
3. `npm start` — Express menyajikan API **dan** `client/dist` (fallback SPA), jadi cukup satu proses di belakang reverse proxy HTTPS.
4. Pastikan proxy meneruskan header `Host`/`X-Forwarded-*`; cookie `Secure` membutuhkan HTTPS.
5. Backup berkala `DATA_DIR/allinkopi.db` dan folder `uploads/`.

Checklist keamanan yang sudah diterapkan: password bcrypt, cookie httpOnly + SameSite=Lax, throttle login per IP+username, validasi Zod di semua input, whitelist tipe file upload (JPG/PNG/WEBP, max 5 MB), dan pengecekan Origin untuk request state-changing di produksi.

---

## Batasan yang diketahui

- Satu instance server (SQLite + upload lokal); untuk multi-instance gunakan Postgres + object storage.
- QRIS dikonfirmasi manual oleh barista — tidak ada integrasi payment gateway.
- Belum ada alur shift / buka-tutup kasir; ringkasan dihitung per hari WIB.
- Data demo di-seed deterministik ~60 hari terakhir; `npm run seed` menghapus data yang ada.
- Gambar menu memakai URL Unsplash dengan fallback lokal; upload baru disimpan di `server/data/uploads`.

---

## Troubleshooting

| Gejala | Solusi |
| --- | --- |
| `node:sqlite` tidak ditemukan | Upgrade Node.js ke ≥ 22.5 (disarankan 24 LTS). |
| Port 4000/5173 dipakai | Hentikan proses lain atau ubah `PORT` / `server.port` di Vite. |
| Login selalu gagal setelah restart | Pastikan `DATA_DIR` sama dan `JWT_SECRET`/`.jwt-secret` tidak berubah. |
| Data ingin di-reset | `npm run seed` (destruktif). |
| Halaman admin blank setelah update kode | Jalankan ulang `npm run dev` / `npm run build`, lalu hard-refresh. |
