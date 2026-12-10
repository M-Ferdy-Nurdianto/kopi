import { Clock3, MapPin, MessageCircle } from 'lucide-react';
import { EmptyState } from '../common/EmptyState';
import { waLink } from '../../lib/format';
import type { StoreSettings } from '../../types';

export function LocationList({ settings }: { settings: StoreSettings | null }) {
  const locations = settings?.locations ?? [];
  const wa = settings
    ? waLink(settings.whatsappNumber, 'Halo All In Kopi, hari ini gerobaknya mangkal di mana?')
    : null;

  return (
    <section id="lokasi" className="bg-map-grid scroll-mt-20 bg-skysoft py-12 md:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-brand">Titik Mangkal</p>
            <h2 className="mt-2 text-balance text-3xl font-extrabold text-ink sm:text-4xl">
              Gerobak biru ada di sekitar kamu
            </h2>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-muted">
              Jadwal bisa menyesuaikan cuaca dan event. Follow WhatsApp kami supaya nggak ketinggalan
              lokasi terbaru.
            </p>
          </div>
          {settings?.openingHours && (
            <div className="inline-flex items-center gap-2 self-start rounded-xl border border-brand-100 bg-white px-4 py-3 text-sm font-semibold text-ink md:self-auto">
              <Clock3 className="h-4 w-4 text-brand" />
              {settings.openingHours}
            </div>
          )}
        </div>

        {locations.length === 0 ? (
          <EmptyState
            icon={MapPin}
            title="Jadwal mangkal sedang disusun"
            description="Hubungi admin lewat WhatsApp untuk tahu gerobak kami sedang di mana."
          />
        ) : (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {locations.map((location, index) => (
              <article key={`${location.name}-${index}`} className="card-surface flex h-full flex-col p-4">
                <div className="flex items-start justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white">
                    <MapPin className="h-4 w-4" />
                  </span>
                  <span className="tnum rounded-full bg-skysoft px-2.5 py-1 text-[11px] font-bold text-brand">
                    Titik {String(index + 1).padStart(2, '0')}
                  </span>
                </div>
                <h3 className="mt-3 text-base font-bold leading-snug text-ink">{location.name}</h3>
                <p className="mt-1 flex-1 text-sm leading-relaxed text-muted">{location.address}</p>
                {location.hours && (
                  <p className="mt-3 flex items-center gap-2 border-t border-line pt-2.5 text-xs font-semibold text-ink">
                    <span className="h-2 w-2 rounded-full bg-green-500" aria-hidden />
                    {location.hours}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}

        {wa && (
          <div className="mt-6 flex flex-col items-start justify-between gap-3 rounded-2xl border border-[#0057B8]/20 bg-white px-5 py-3.5 shadow-xs sm:flex-row sm:items-center">
            <p className="text-sm font-medium text-muted">
              Mau pastikan gerobak sudah buka? <span className="font-bold text-ink">Tanya langsung via WhatsApp.</span>
            </p>
            <a
              href={wa}
              target="_blank"
              rel="noreferrer"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-brand-600"
            >
              <MessageCircle className="h-3.5 w-3.5" /> Cek lokasi hari ini
            </a>
          </div>
        )}
      </div>
    </section>
  );
}
