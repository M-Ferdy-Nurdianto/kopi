import { Banknote, Coffee, QrCode, TrendingUp } from 'lucide-react';
import { cn, formatNumber, longDateWib, rupiah } from '../../lib/format';
import type { DailyStats } from '../../types';

interface DepositSummaryProps {
  stats: DailyStats;
  date: string;
}

export function DepositSummary({ stats, date }: DepositSummaryProps) {
  const cards = [
    {
      label: 'Total Cash',
      value: rupiah(stats.cash),
      hint: 'Uang fisik yang dipegang',
      icon: Banknote,
      tone: 'bg-green-50 text-green-700',
      valueClass: 'text-green-700',
    },
    {
      label: 'Total QRIS',
      value: rupiah(stats.qris),
      hint: 'Pembayaran non-tunai',
      icon: QrCode,
      tone: 'bg-sky-50 text-sky-700',
      valueClass: 'text-sky-700',
    },
    {
      label: 'Cup Terjual',
      value: `${formatNumber(stats.cups)} cup`,
      hint: `${formatNumber(stats.successCount)} transaksi sukses`,
      icon: Coffee,
      tone: 'bg-gold/10 text-[#8a6524]',
      valueClass: 'text-ink',
    },
    {
      label: 'Omzet Hari Ini',
      value: rupiah(stats.revenue),
      hint: stats.voidCount > 0 ? `${stats.voidCount} transaksi cancel` : 'Tanpa transaksi cancel',
      icon: TrendingUp,
      tone: 'bg-brand-50 text-brand',
      valueClass: 'text-brand',
    },
  ];

  return (
    <section aria-label="Ringkasan setoran hari ini">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-ink sm:text-lg">Setoran hari ini</h2>
          <p className="text-xs font-medium text-muted">{longDateWib(date)}</p>
        </div>
        <p className="hidden rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-muted shadow-sm sm:block">
          Hanya transaksi sukses
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-2xl border border-line bg-white p-4 shadow-card">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-wide text-muted">{card.label}</p>
                <span className={cn('flex h-8 w-8 items-center justify-center rounded-lg', card.tone)}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className={cn('tnum mt-2 text-lg font-extrabold leading-tight sm:text-xl', card.valueClass)}>
                {card.value}
              </p>
              <p className="mt-1 truncate text-[11px] font-medium text-muted">{card.hint}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
