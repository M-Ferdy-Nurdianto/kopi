import { ShoppingBag } from 'lucide-react';
import { Button } from '../common/Button';
import { formatNumber, rupiah } from '../../lib/format';

interface CartBarProps {
  count: number;
  total: number;
  onCheckout: () => void;
}

export function CartBar({ count, total, onCheckout }: CartBarProps) {
  if (count === 0) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 shadow-[0_-8px_30px_-18px_rgba(15,23,42,0.35)] backdrop-blur-sm">
      <div className="safe-bottom mx-auto flex max-w-5xl items-center gap-3 px-4 py-3 sm:px-6">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand">
          <ShoppingBag className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold text-muted">
            {formatNumber(count)} item · keranjang
          </p>
          <p className="tnum truncate text-lg font-extrabold leading-tight text-ink">{rupiah(total)}</p>
        </div>
        <Button size="lg" onClick={onCheckout} className="shrink-0 px-5 sm:px-8">
          Bayar
        </Button>
      </div>
    </div>
  );
}
