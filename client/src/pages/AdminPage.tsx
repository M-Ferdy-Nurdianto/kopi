import { useEffect, useState } from 'react';
import { NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Coffee,
  Download,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  MonitorSmartphone,
  Receipt,
  Store,
  UsersRound,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { BrandMark } from '../components/common/BrandMark';
import { OverviewSection } from '../components/admin/OverviewSection';
import { MenuAnalyticsSection } from '../components/admin/MenuAnalyticsSection';
import { TransactionsSection } from '../components/admin/TransactionsSection';
import { MenusSection } from '../components/admin/MenusSection';
import { BaristasSection } from '../components/admin/BaristasSection';
import { StoreSettingsSection } from '../components/admin/StoreSettingsSection';
import { ExportSection } from '../components/admin/ExportSection';
import { cn, initials } from '../lib/format';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

const navItems: NavItem[] = [
  { to: '/admin', label: 'Ringkasan', icon: LayoutDashboard, end: true },
  { to: '/admin/analytics', label: 'Analitik Menu', icon: BarChart3 },
  { to: '/admin/transactions', label: 'Transaksi', icon: Receipt },
  { to: '/admin/menus', label: 'Menu', icon: Coffee },
  { to: '/admin/baristas', label: 'Barista', icon: UsersRound },
  { to: '/admin/settings', label: 'Konten Landing', icon: Store },
  { to: '/admin/export', label: 'Export Laporan', icon: Download },
];

export default function AdminPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = drawerOpen ? 'hidden' : previous;
    return () => {
      document.body.style.overflow = previous;
    };
  }, [drawerOpen]);

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  const nav = <AdminNav onNavigate={() => setDrawerOpen(false)} />;

  return (
    <div className="min-h-screen bg-skysoft">
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-3 border-b border-line bg-white px-4 lg:hidden">
        <BrandMark size="sm" />
        <div className="flex items-center gap-1.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-[11px] font-extrabold text-white">
            {initials(user?.name ?? 'Admin')}
          </span>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-ink transition-colors hover:bg-skysoft"
            aria-label="Buka navigasi admin"
            aria-expanded={drawerOpen}
          >
            <MenuIcon className="h-5 w-5" />
          </button>
        </div>
      </header>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-ink/45"
            onClick={() => setDrawerOpen(false)}
            aria-hidden
          />
          <div className="relative flex h-full w-[86%] max-w-xs flex-col bg-white shadow-2xl animate-fade-up">
            <div className="flex h-14 items-center justify-between border-b border-line px-4">
              <BrandMark size="sm" showTagline />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-muted hover:bg-skysoft"
                aria-label="Tutup navigasi"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto py-2">{nav}</div>
            <div className="border-t border-line p-3">
              <AdminIdentity name={user?.name ?? ''} username={user?.username ?? ''} onLogout={handleLogout} />
            </div>
          </div>
        </div>
      )}

      <div className="lg:flex">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-line bg-white lg:flex">
          <div className="flex h-16 items-center border-b border-line px-5">
            <BrandMark size="md" showTagline />
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-4">
            <p className="px-2 pb-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-muted">
              Panel Admin
            </p>
            {nav}
            <a
              href="/"
              className="mt-4 flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm font-semibold text-muted transition-colors hover:bg-skysoft hover:text-ink"
            >
              <MonitorSmartphone className="h-4 w-4" />
              Lihat landing page
            </a>
          </div>

          <div className="border-t border-line p-3">
            <AdminIdentity name={user?.name ?? ''} username={user?.username ?? ''} onLogout={handleLogout} />
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
          <div className="mx-auto max-w-[1240px]">
            <Routes>
              <Route index element={<OverviewSection />} />
              <Route path="analytics" element={<MenuAnalyticsSection />} />
              <Route path="transactions" element={<TransactionsSection />} />
              <Route path="menus" element={<MenusSection />} />
              <Route path="baristas" element={<BaristasSection />} />
              <Route path="settings" element={<StoreSettingsSection />} />
              <Route path="export" element={<ExportSection />} />
            </Routes>
          </div>
        </main>
      </div>

      <div className="fixed inset-0 z-[90] flex items-center justify-center bg-skysoft px-6 text-center lg:hidden">
        <div className="w-full max-w-sm rounded-2xl border border-line bg-white p-6 shadow-card">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand">
            <MonitorSmartphone className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-extrabold text-ink">Buka di Desktop / Laptop</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            Panel Admin dirancang untuk layar besar agar grafik, tabel transaksi, dan export laporan
            lebih nyaman dibaca.
          </p>
          <div className="mt-5 flex flex-col gap-2">
            <a
              href="/"
              className="inline-flex h-11 items-center justify-center rounded-xl bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-brand-600"
            >
              Kembali ke Beranda
            </a>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-line bg-white px-4 text-xs font-bold text-muted hover:text-ink"
            >
              Keluar Akun
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function AdminNav({ onNavigate }: { onNavigate: () => void }) {
  const location = useLocation();

  return (
    <nav className="space-y-1" aria-label="Navigasi admin">
      {navItems.map((item) => {
        const active = item.end
          ? location.pathname === item.to
          : location.pathname.startsWith(item.to);
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={cn(
              'flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors',
              active ? 'bg-brand text-white shadow-sm' : 'text-muted hover:bg-skysoft hover:text-ink',
            )}
            aria-current={active ? 'page' : undefined}
          >
            <Icon className={cn('h-4 w-4 shrink-0', active ? 'text-white' : 'text-muted')} />
            {item.label}
          </NavLink>
        );
      })}
    </nav>
  );
}

function AdminIdentity({
  name,
  username,
  onLogout,
}: {
  name: string;
  username: string;
  onLogout: () => void;
}) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl px-1">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-[11px] font-extrabold text-white">
        {initials(name || 'Admin')}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-ink">{name || 'Admin'}</p>
        <p className="truncate text-[11px] text-muted">@{username || 'admin'}</p>
      </div>
      <button
        type="button"
        onClick={onLogout}
        className="flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-red-50 hover:text-red-600"
        aria-label="Keluar dari akun"
        title="Keluar"
      >
        <LogOut className="h-4 w-4" />
      </button>
    </div>
  );
}
