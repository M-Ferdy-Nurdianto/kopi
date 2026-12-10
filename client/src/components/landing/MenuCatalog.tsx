import { useMemo, useState } from 'react';
import { Coffee, SearchX } from 'lucide-react';
import { Badge } from '../common/Badge';
import { EmptyState } from '../common/EmptyState';
import { MenuImage } from '../common/MenuImage';
import { cn, rupiah } from '../../lib/format';
import type { Menu } from '../../types';

interface MenuCatalogProps {
  menus: Menu[];
  categories: string[];
}

export function MenuCatalog({ menus, categories }: MenuCatalogProps) {
  const [active, setActive] = useState('Semua');

  const filtered = useMemo(
    () => (active === 'Semua' ? menus : menus.filter((menu) => menu.category === active)),
    [menus, active],
  );

  return (
    <section id="menu" className="scroll-mt-20 bg-white py-12 md:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-brand">Menu All In Kopi</p>
            <h2 className="mt-2 text-balance text-3xl font-extrabold text-ink sm:text-4xl">
              Pilihan yang bikin balik lagi
            </h2>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-muted">
              Semua diracik di gerobak, bukan disimpan semalaman. Menu yang tampil di sini selalu
              yang sedang tersedia hari ini.
            </p>
          </div>
          <p className="flex items-center gap-2 text-sm font-medium text-muted">
            <Coffee className="h-4 w-4 text-brand" /> Pesan langsung di gerobak · Cash & QRIS
          </p>
        </div>

        <div className="scrollbar-none mt-8 flex gap-2 overflow-x-auto pb-1">
          {['Semua', ...categories].map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setActive(category)}
              aria-pressed={active === category}
              className={cn(
                'shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors',
                active === category
                  ? 'border-brand bg-brand text-white'
                  : 'border-line bg-white text-muted hover:border-brand-200 hover:text-ink',
              )}
            >
              {category}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="Menu belum tersedia"
            description="Kategori ini sedang kosong. Coba kategori lain atau cek kembali nanti."
          />
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {filtered.map((menu) => (
              <article
                key={menu.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-[#0057B8]/50 hover:shadow-md"
              >
                <div className="relative">
                  <MenuImage src={menu.imageUrl} alt={menu.name} className="aspect-[4/3] w-full" />
                  {menu.isBestSeller && (
                    <span className="absolute left-2.5 top-2.5 rounded-full bg-gold px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink shadow-sm">
                      Best Seller
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">{menu.category}</p>
                  <h3 className="mt-1 line-clamp-2 flex-1 text-[15px] font-bold leading-snug text-ink">
                    {menu.name}
                  </h3>
                  <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2.5">
                    <p className="tnum text-base font-extrabold text-brand">{rupiah(menu.price)}</p>
                    <Badge tone="green" dot>
                      Tersedia
                    </Badge>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
