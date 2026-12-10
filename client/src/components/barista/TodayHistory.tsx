import { Ban, Receipt } from 'lucide-react';
import { EmptyState } from '../common/EmptyState';
import { MethodBadge, StatusBadge } from '../common/Badge';
import { cn, itemSummary, rupiah, timeWib } from '../../lib/format';
import type { Order } from '../../types';

interface TodayHistoryProps {
  orders: Order[];
  onVoid: (order: Order) => void;
}

export function TodayHistory({ orders, onVoid }: TodayHistoryProps) {
  if (orders.length === 0) {
    return (
      <EmptyState
        icon={Receipt}
        title="Belum ada transaksi hari ini"
        description="Semua order yang kamu buat akan muncul di sini, lengkap dengan status dan alasan void."
      />
    );
  }

  return (
    <ul className="space-y-2.5">
      {orders.map((order) => (
        <li
          key={order.id}
          className={cn(
            'rounded-2xl border bg-white p-4 shadow-card',
            order.status === 'void' ? 'border-red-200' : 'border-line',
          )}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="tnum text-sm font-extrabold text-ink">{timeWib(order.createdAt)}</span>
              <MethodBadge method={order.paymentMethod} />
              <StatusBadge status={order.status} />
            </div>
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  'tnum text-base font-extrabold',
                  order.status === 'void' ? 'text-muted line-through' : 'text-ink',
                )}
              >
                {rupiah(order.totalAmount)}
              </span>
              {order.status === 'success' && (
                <button
                  type="button"
                  onClick={() => onVoid(order)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-bold text-red-600 transition-colors hover:border-red-200 hover:bg-red-50"
                >
                  <Ban className="h-3.5 w-3.5" /> Void
                </button>
              )}
            </div>
          </div>

          <p className="mt-1 text-xs font-medium text-muted">{order.invoiceNumber}</p>
          <p className="mt-2 text-sm leading-relaxed text-ink">{itemSummary(order.items)}</p>

          {order.paymentMethod === 'cash' && order.cashReceived !== null && order.status === 'success' && (
            <p className="tnum mt-2 text-xs text-muted">
              Diterima {rupiah(order.cashReceived)} · Kembalian {rupiah(order.changeAmount ?? 0)}
            </p>
          )}

          {order.status === 'void' && order.voidReason && (
            <p className="mt-2 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700">
              Cancel: {order.voidReason}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}
