import { ArrowDown, Banknote, Clock3, MapPin, MessageCircle } from 'lucide-react';
import { Button } from '../common/Button';
import { MenuImage } from '../common/MenuImage';
import { rupiah, waLink } from '../../lib/format';
import type { Menu, StoreSettings } from '../../types';

interface HeroProps {
  menus: Menu[];
  settings: StoreSettings | null;
}

export function Hero({ menus, settings }: HeroProps) {
  const featured = menus.find((menu) => menu.isBestSeller) ?? menus[0];
  const nextLocation = settings?.locations?.[0];
  const wa = settings
    ? waLink(settings.whatsappNumber, 'Halo Kopi All In, mau tanya soal pesan untuk acara.')
    : null;

  return (
    <section className="bg-dot-grid relative overflow-hidden bg-skysoft">
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-6 left-4 select-none font-display text-[7rem] font-black leading-none tracking-tighter text-brand/[0.045] sm:text-[10rem]"
      >
        ALL IN
      </div>
      <div className="relative mx-auto max-w-6xl px-4 pb-10 pt-8 sm:px-6 sm:pt-10 lg:pb-12 lg:pt-12">
        <div className="grid items-center gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12">
          <div className="animate-fade-up">
            <p className="mb-2.5 text-xs font-bold uppercase tracking-[0.14em] text-brand">
              All In Kopi · Mojokerto &amp; Surabaya
            </p>
            <h1 className="text-balance font-display text-[2.25rem] font-extrabold leading-[1.08] text-ink sm:text-5xl lg:text-[3.25rem]">
              Kopi segar,
              <br />
              siap nemenin{' '}
              <span className="relative inline-block text-brand">
                harimu
                <span className="absolute -bottom-1 left-0 h-1.5 w-full rounded-full bg-[#C5963E]/85" aria-hidden />
              </span>
              .
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-muted sm:text-lg">
              Dari es kopi susu gula aren sampai matcha latte, semuanya diracik langsung di tempat
              dengan harga yang pas di kantong.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href="#menu">
                <Button size="lg" className="w-full sm:w-auto" leftIcon={<ArrowDown className="h-4 w-4" />}>
                  Lihat Menu
                </Button>
              </a>
              {wa && (
                <a href={wa} target="_blank" rel="noreferrer">
                  <Button
                    size="lg"
                    variant="secondary"
                    className="w-full border-white bg-white/80 sm:w-auto"
                    leftIcon={<MessageCircle className="h-4 w-4 text-[#128C4A]" />}
                  >
                    Pesan untuk Acara
                  </Button>
                </a>
              )}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium text-muted">
              <span className="flex items-center gap-1.5">
                <Banknote className="h-4 w-4 text-brand" /> Cash &amp; QRIS
              </span>
              <span className="flex items-center gap-1.5">
                <Clock3 className="h-4 w-4 text-brand" /> {settings?.openingHours ?? 'Buka setiap hari'}
              </span>
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-brand" /> {settings?.locations?.length ?? 0} lokasi
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[390px] animate-fade-up lg:max-w-none">
            <div className="relative rounded-3xl border-2 border-[#0057B8]/15 bg-white p-3 shadow-lg sm:p-3.5">
              <span className="absolute -top-3 right-4 z-10 -rotate-2 rounded-lg bg-[#C5963E] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white shadow-sm">
                BEST SELLER • MULAI 12RB
              </span>
              <div className="relative overflow-hidden rounded-2xl">
                <MenuImage
                  src={featured?.imageUrl ?? null}
                  alt={featured?.name ?? 'All In Kopi'}
                  className="aspect-[4/4.3] w-full sm:aspect-[4/4]"
                  iconClassName="h-14 w-14"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/75 via-ink/20 to-transparent p-4 pt-16">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-100">
                    Paling laris
                  </p>
                  <p className="mt-0.5 font-display text-lg font-bold text-white">
                    {featured?.name ?? 'Es Kopi Susu Gula Aren'}
                  </p>
                  <p className="tnum text-sm font-bold text-white/90">
                    {featured ? rupiah(featured.price) : 'Rp 15.000'}
                  </p>
                </div>
              </div>

              {nextLocation && (
                <div className="flex items-center justify-between gap-3 px-2 pb-1 pt-4">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand">
                      <MapPin className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                        Lokasi hari ini
                      </p>
                      <p className="truncate text-sm font-bold text-ink">
                        {nextLocation.name} · {nextLocation.hours}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
