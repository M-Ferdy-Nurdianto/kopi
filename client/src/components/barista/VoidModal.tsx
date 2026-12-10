import { useEffect, useState } from 'react';
import { AlertTriangle, Ban } from 'lucide-react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { errorMessage } from '../../lib/api';
import { rupiah, timeWib } from '../../lib/format';
import type { Order } from '../../types';

interface VoidModalProps {
  order: Order | null;
  onClose: () => void;
  onConfirm: (order: Order, reason: string) => Promise<void>;
}

export function VoidModal({ order, onClose, onConfirm }: VoidModalProps) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (order) {
      setReason('');
      setError(null);
      setSubmitting(false);
    }
  }, [order]);

  async function handleConfirm() {
    if (!order) return;
    if (reason.trim().length < 5) {
      setError('Tulis alasan minimal 5 karakter agar audit tetap jelas.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onConfirm(order, reason.trim());
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={Boolean(order)}
      onClose={onClose}
      title="Cancel transaksi?"
      description="Transaksi yang di-cancel tidak dihitung dalam omzet, tetapi tetap tercatat di riwayat."
      footer={
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={onClose} disabled={submitting}>
            Kembali
          </Button>
          <Button
            variant="danger"
            className="flex-1"
            loading={submitting}
            onClick={handleConfirm}
            leftIcon={<Ban className="h-4 w-4" />}
          >
            Cancel Transaksi
          </Button>
        </div>
      }
      dismissible={!submitting}
      size="sm"
    >
      {order && (
        <div className="space-y-4">
          <div className="rounded-xl border border-line bg-slate-50 p-3.5 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted">Invoice</span>
              <span className="tnum font-bold text-ink">{order.invoiceNumber}</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-3">
              <span className="text-muted">Waktu</span>
              <span className="tnum font-semibold text-ink">{timeWib(order.createdAt)} WIB</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-3">
              <span className="text-muted">Total</span>
              <span className="tnum font-extrabold text-ink">{rupiah(order.totalAmount)}</span>
            </div>
          </div>

          <div>
            <label htmlFor="void-reason" className="text-sm font-semibold text-ink">
              Alasan cancel <span className="text-red-500">*</span>
            </label>
            <textarea
              id="void-reason"
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                setError(null);
              }}
              rows={3}
              maxLength={240}
              placeholder="Contoh: pelanggan membatalkan pesanan."
              className="mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-3 text-sm text-ink placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand-100/70"
            />
            <p className="mt-1 text-right text-[11px] text-muted">{reason.length}/240</p>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700">
              {error}
            </div>
          )}

          <p className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            Barista tidak bisa menghapus transaksi. Pastikan alasan void sudah benar sebelum melanjutkan.
          </p>
        </div>
      )}
    </Modal>
  );
}
