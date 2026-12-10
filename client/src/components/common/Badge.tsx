import type { ReactNode } from 'react';
import { cn } from '../../lib/format';

type BadgeTone = 'blue' | 'green' | 'red' | 'gold' | 'gray' | 'sky';

const tones: Record<BadgeTone, string> = {
  blue: 'bg-brand-50 text-brand-700 border-brand-100',
  green: 'bg-green-50 text-green-700 border-green-200',
  red: 'bg-red-50 text-red-700 border-red-200',
  gold: 'bg-gold/10 text-[#8a6524] border-gold/30',
  gray: 'bg-slate-100 text-slate-600 border-slate-200',
  sky: 'bg-sky-50 text-sky-700 border-sky-200',
};

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
  dot?: boolean;
}

export function Badge({ tone = 'gray', children, className, dot }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold leading-5',
        tones[tone],
        className,
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </span>
  );
}

export function MethodBadge({ method }: { method: 'cash' | 'qris' }) {
  return <Badge tone={method === 'cash' ? 'green' : 'sky'}>{method === 'cash' ? 'Cash' : 'QRIS'}</Badge>;
}

export function StatusBadge({ status }: { status: 'success' | 'void' }) {
  return (
    <Badge tone={status === 'success' ? 'green' : 'red'} dot>
      {status === 'success' ? 'Sukses' : 'Cancel'}
    </Badge>
  );
}
