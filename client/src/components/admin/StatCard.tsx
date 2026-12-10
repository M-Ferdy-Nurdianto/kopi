import type { LucideIcon } from 'lucide-react';
import { cn } from '../../lib/format';

type Tone = 'brand' | 'green' | 'sky' | 'red' | 'gold' | 'ink';

const toneStyles: Record<Tone, { tile: string; value: string }> = {
  brand: { tile: 'bg-brand-50 text-brand', value: 'text-ink' },
  green: { tile: 'bg-green-50 text-green-700', value: 'text-green-700' },
  sky: { tile: 'bg-sky-50 text-sky-700', value: 'text-sky-700' },
  red: { tile: 'bg-red-50 text-red-600', value: 'text-red-600' },
  gold: { tile: 'bg-gold/10 text-[#8a6524]', value: 'text-ink' },
  ink: { tile: 'bg-slate-100 text-slate-700', value: 'text-ink' },
};

interface StatCardProps {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  tone?: Tone;
}

export function StatCard({ label, value, hint, icon: Icon, tone = 'brand' }: StatCardProps) {
  const styles = toneStyles[tone];
  return (
    <div className="card-surface p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-bold uppercase tracking-wide text-muted">{label}</p>
        <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', styles.tile)}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className={cn('tnum mt-3 text-xl font-extrabold leading-tight sm:text-2xl', styles.value)}>{value}</p>
      {hint && <p className="mt-1 text-xs font-medium text-muted">{hint}</p>}
    </div>
  );
}
