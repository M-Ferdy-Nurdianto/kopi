import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu as MenuIcon, MessageCircle, X } from 'lucide-react';
import { BrandMark } from '../common/BrandMark';
import { Button } from '../common/Button';
import { waLink } from '../../lib/format';
import type { StoreSettings } from '../../types';

const links = [
  { label: 'Menu', href: '#menu' },
  { label: 'Lokasi', href: '#lokasi' },
  { label: 'Event', href: '#event' },
];

export function SiteHeader({ settings }: { settings: StoreSettings | null }) {
  const [open, setOpen] = useState(false);
  const wa = settings ? waLink(settings.whatsappNumber, 'Halo All In Kopi, saya mau tanya soal pesanan event.') : null;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/">
          <BrandMark size="md" showTagline />
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Navigasi utama">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-muted transition-colors hover:bg-skysoft hover:text-ink"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Link
            to="/login"
            className="rounded-lg px-3 py-2 text-sm font-semibold text-muted transition-colors hover:text-brand"
          >
            Masuk Staf
          </Link>
          {wa && (
            <a href={wa} target="_blank" rel="noreferrer">
              <Button size="md" leftIcon={<MessageCircle className="h-4 w-4" />}>
                Pesan Event
              </Button>
            </a>
          )}
        </div>

        <button
          type="button"
          className="rounded-xl p-2.5 text-ink transition-colors hover:bg-skysoft md:hidden"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-label={open ? 'Tutup menu' : 'Buka menu'}
        >
          {open ? <X className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-line bg-white px-4 pb-4 pt-2 md:hidden">
          <nav className="flex flex-col" aria-label="Navigasi mobile">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-3 text-sm font-semibold text-ink transition-colors hover:bg-skysoft"
              >
                {link.label}
              </a>
            ))}
            <Link
              to="/login"
              className="rounded-lg px-3 py-3 text-sm font-semibold text-muted transition-colors hover:bg-skysoft"
            >
              Masuk Staf
            </Link>
          </nav>
          {wa && (
            <a href={wa} target="_blank" rel="noreferrer" className="mt-2 block">
              <Button className="w-full" leftIcon={<MessageCircle className="h-4 w-4" />}>
                Pesan untuk Event
              </Button>
            </a>
          )}
        </div>
      )}
    </header>
  );
}
