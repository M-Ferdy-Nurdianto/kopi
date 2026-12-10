import { Link } from 'react-router-dom';
import { LockKeyhole, MapPin, MessageCircle, Clock3, Instagram } from 'lucide-react';
import { BrandMark } from '../common/BrandMark';
import { waLink } from '../../lib/format';
import type { StoreSettings } from '../../types';

export function SiteFooter({ settings }: { settings: StoreSettings | null }) {
  const year = new Date().getFullYear();
  const wa = settings
    ? waLink(settings.whatsappNumber, 'Halo Kopi All In, mau tanya-tanya dulu.')
    : null;

  return (
    <footer className="border-t-2 border-[#0057B8]/15 bg-[#F8FAFC]">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <BrandMark size="md" showTagline />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
            Kopi keliling di area Mojokerto dan Surabaya. Sedia menu coffee dan non-coffee,
            bisa mampir langsung atau pesan untuk acara.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-bold text-ink">Kunjungi</h3>
          <ul className="mt-3 space-y-2.5 text-sm text-muted">
            <li>
              <a href="#menu" className="transition-colors hover:text-brand">
                Katalog Menu
              </a>
            </li>
            <li>
              <a href="#lokasi" className="transition-colors hover:text-brand">
                Titik Mangkal
              </a>
            </li>
            <li>
              <a href="#event" className="transition-colors hover:text-brand">
                Pesan Event
              </a>
            </li>
            <li>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition-colors hover:text-brand"
              >
                <LockKeyhole className="h-3.5 w-3.5" /> Akses Staf
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold text-ink">Kontak</h3>
          <ul className="mt-3 space-y-3 text-sm text-muted">
            <li>
              <a
                href="https://instagram.com/kopiallin/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 transition-colors hover:text-brand"
              >
                <Instagram className="h-4 w-4 text-brand" /> @kopiallin
              </a>
            </li>
            {wa && (
              <li>
                <a
                  href={wa}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 transition-colors hover:text-brand"
                >
                  <MessageCircle className="h-4 w-4 text-brand" /> WhatsApp Admin
                </a>
              </li>
            )}
            <li className="flex items-start gap-2">
              <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              {settings?.openingHours ?? 'Jam operasional menyusul'}
            </li>
            {settings?.locations?.[0] && (
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                {settings.locations[0].name}
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {year} All In Kopi. Mojokerto &amp; Surabaya.</p>
          <p className="font-medium">Buka setiap hari, cek lokasi terbaru di atas.</p>
        </div>
      </div>
    </footer>
  );
}
