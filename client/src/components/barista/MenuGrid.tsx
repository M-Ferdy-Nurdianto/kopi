import { useMemo, useState } from 'react';
import { Minus, Search, SearchX, X } from 'lucide-react';
import { MenuImage } from '../common/MenuImage';
import { EmptyState } from '../common/EmptyState';
import { cn, rupiah } from '../../lib/format';
import type { Menu } from '../../types';

interface MenuGridProps {
  menus: Menu[];
  cart: Record<string, number>;
  onAdd: (menu: Menu) => void;
  onDecrement: (menuId: string) => void;
}

export function MenuGrid({ menus, cart, onAdd, onDecrement }: MenuGridProps) {
  const [category, setCategory] = useState('Semua');
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState('');

  const categories = useMemo(
    () => ['Semua', ...Array.from(new Set(menus.map((menu) => menu.category)))],
    [menus],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return menus.filter((menu) => {
      if (category !== 'Semua' && menu.category !== category) return false;
      if (term && !menu.name.toLowerCase().includes(term)) return false;
      return true;
    });
  }, [menus, category, search]);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <div className="scrollbar-none flex flex-1 gap-1.5 overflow-x-auto py-0.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              aria-pressed={category === cat}
              className={cn(
                'shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors',
                category === cat
                  ? 'border-brand bg-brand text-white'
                  : 'border-line bg-white text-muted hover:border-brand-200 hover:text-ink',
              )}
            >
              {cat}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            setSearchOpen((v) => !v);
            if (searchOpen) setSearch('');
          }}
          aria-label="Cari menu"
          className={cn(
            'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors',
            searchOpen || search
              ? 'border-brand bg-brand-50 text-brand'
              : 'border-line bg-white text-muted hover:text-ink',
          )}
        >
          {searchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
        </button>
      </div>

      {searchOpen && (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            autoFocus
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari nama menu…"
            className="h-10 w-full rounded-xl border border-line bg-white pl-9 pr-3 text-sm text-ink placeholder:text-slate-400 focus:border-brand focus:outline-none"
          />
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="Menu tidak ditemukan"
          description="Coba ganti kata kunci atau pilih kategori Semua."
        />
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
          {filtered.map((menu) => {
            const qty = cart[menu.id] ?? 0;
            return (
              <div
                key={menu.id}
                role="button"
                tabIndex={0}
                onClick={() => onAdd(menu)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onAdd(menu);
                  }
                }}
                className={cn(
                  'group flex cursor-pointer select-none flex-col overflow-hidden rounded-xl border bg-white text-left transition-transform active:scale-95',
                  qty > 0 ? 'border-brand ring-2 ring-[#0057B8]' : 'border-line hover:border-brand-200',
                )}
              >
                <div className="relative">
                  <MenuImage src={menu.imageUrl} alt={menu.name} className="aspect-[4/3] w-full" />
                  {qty > 0 && (
                    <>
                      <span className="tnum absolute right-2 top-2 flex h-6 min-w-[24px] items-center justify-center rounded-full bg-[#0057B8] px-1.5 text-xs font-extrabold text-white shadow">
                        {qty}
                      </span>
                      <button
                        type="button"
                        aria-label={`Kurangi ${menu.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onDecrement(menu.id);
                        }}
                        className="absolute bottom-2 left-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-ink shadow transition-colors hover:bg-red-50 hover:text-red-600"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-2.5">
                  <h3 className="line-clamp-2 flex-1 text-sm font-bold leading-snug text-ink">{menu.name}</h3>
                  <p className="tnum mt-1 text-sm font-extrabold text-brand">{rupiah(menu.price)}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
