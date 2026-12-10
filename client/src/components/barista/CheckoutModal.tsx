import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Banknote, ChevronDown, ChevronUp, Minus, Plus, QrCode, X } from 'lucide-react';
import { Button } from '../common/Button';
import { errorMessage } from '../../lib/api';
import { rupiah } from '../../lib/format';
import type { Order, PaymentMethod } from '../../types';
import type { CartLine, CheckoutPayload } from './types';

interface CheckoutModalProps {
  open: boolean;
  lines: CartLine[];
  total: number;
  onClose: () => void;
  onChangeQuantity: (menuId: string, quantity: number) => void;
  onSubmit: (payload: CheckoutPayload) => Promise<Order>;
}

const quickAmounts = [
  { label: '10rb', value: 10_000 },
  { label: '20rb', value: 20_000 },
  { label: '50rb', value: 50_000 },
  { label: '100rb', value: 100_000 },
];

export function CheckoutModal({
  open,
  lines,
  total,
  onClose,
  onChangeQuantity,
  onSubmit,
}: CheckoutModalProps) {
  const [showCalc, setShowCalc] = useState(false);
  const [cash, setCash] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<PaymentMethod | null>(null);

  useEffect(() => {
    if (open) {
      setShowCalc(false);
      setCash('');
      setError(null);
      setSubmitting(null);
    }
  }, [open]);

  if (!open) return null;

  const cashValue = cash.trim() ? Number(cash) : total;
  const change = cashValue - total;

  async function handlePay(method: PaymentMethod) {
    if (lines.length === 0 || submitting) return;
    if (method === 'cash' && showCalc && cash.trim() && cashValue < total) {
      setError('Uang diterima kurang dari total.');
      return;
    }

    setSubmitting(method);
    setError(null);
    try {
      await onSubmit({
        paymentMethod: method,
        cashReceived: method === 'cash' ? (showCalc && cash.trim() ? cashValue : total) : null,
        items: lines.map((l) => ({ menuId: l.menu.id, quantity: l.quantity })),
      });
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(null);
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center">
      <div
        className="absolute inset-0 bg-ink/40 transition-opacity"
        onClick={submitting ? undefined : onClose}
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Pembayaran"
        className="relative flex max-h-[85vh] w-full max-w-lg flex-col rounded-t-2xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <div>
            <h2 className="text-base font-bold text-ink">Ringkasan Order</h2>
            <p className="tnum text-xs font-semibold text-brand">Total {rupiah(total)}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={Boolean(submitting)}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-skysoft hover:text-ink"
            aria-label="Tutup"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
          <div className="divide-y divide-slate-100">
            {lines.map(({ menu, quantity }) => (
              <div key={menu.id} className="flex items-center justify-between gap-2 py-2">
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">
                  {menu.name}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onChangeQuantity(menu.id, quantity - 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-line text-ink hover:bg-skysoft"
                    aria-label={`Kurangi ${menu.name}`}
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="tnum w-5 text-center text-xs font-bold text-ink">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => onChangeQuantity(menu.id, quantity + 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-line text-ink hover:bg-skysoft"
                    aria-label={`Tambah ${menu.name}`}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                <span className="tnum w-20 text-right text-sm font-bold text-ink">
                  {rupiah(menu.price * quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-100 pt-2">
            <button
              type="button"
              onClick={() => setShowCalc((v) => !v)}
              className="flex w-full items-center justify-between py-1 text-xs font-bold text-brand"
            >
              <span>+ Hitung kembalian (opsional)</span>
              {showCalc ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>

            {showCalc && (
              <div className="mt-2 space-y-2 rounded-xl bg-slate-50 p-3">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCash(String(total))}
                    className="rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-bold text-ink hover:border-brand"
                  >
                    Uang Pas
                  </button>
                  {quickAmounts.map((q) => (
                    <button
                      key={q.value}
                      type="button"
                      onClick={() => setCash(String(q.value))}
                      className="rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-bold text-ink hover:border-brand"
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  inputMode="numeric"
                  value={cash}
                  onChange={(e) => setCash(e.target.value)}
                  placeholder={`Nominal diterima (min ${rupiah(total)})`}
                  className="h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink focus:border-brand focus:outline-none"
                />
                {cash.trim() && (
                  <p className={`tnum text-xs font-bold ${change >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                    {change >= 0 ? `Kembalian: ${rupiah(change)}` : `Kurang: ${rupiah(Math.abs(change))}`}
                  </p>
                )}
              </div>
            )}
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{error}</p>
          )}
        </div>

        <div className="safe-bottom grid grid-cols-2 gap-2.5 border-t border-line bg-slate-50/70 px-4 py-3">
          <Button
            onClick={() => handlePay('cash')}
            loading={submitting === 'cash'}
            disabled={Boolean(submitting) || lines.length === 0}
            className="w-full bg-[#15803D] hover:bg-[#166534]"
            leftIcon={<Banknote className="h-4 w-4" />}
          >
            Bayar Cash
          </Button>
          <Button
            onClick={() => handlePay('qris')}
            loading={submitting === 'qris'}
            disabled={Boolean(submitting) || lines.length === 0}
            className="w-full"
            leftIcon={<QrCode className="h-4 w-4" />}
          >
            Bayar QRIS
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
