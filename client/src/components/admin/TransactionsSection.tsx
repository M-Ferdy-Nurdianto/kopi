import { useCallback, useEffect, useMemo, useState } from 'react';
import { FilterX, Receipt, RefreshCw } from 'lucide-react';
import { SectionHeader } from './SectionHeader';
import { Button } from '../common/Button';
import { EmptyState } from '../common/EmptyState';
import { MethodBadge, StatusBadge } from '../common/Badge';
import { Spinner } from '../common/Spinner';
import { api } from '../../lib/api';
import { buildMockReport, mockBaristas } from '../../data/mockReportData';
import {
  addDays,
  dateTimeWib,
  dayStartUtc,
  formatInvoiceCode,
  itemSummary,
  jakartaTodayKey,
  rupiah,
} from '../../lib/format';
import type { BaristaAccount, PaginatedOrders } from '../../types';

const PAGE_SIZE = 50;

const selectClass =
  'h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand-100/70';

export function TransactionsSection() {
  const today = jakartaTodayKey();
  const [from, setFrom] = useState(addDays(today, -29));
  const [to, setTo] = useState(today);
  const [baristaId, setBaristaId] = useState('');
  const [method, setMethod] = useState('');
  const [status, setStatus] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [baristas, setBaristas] = useState<BaristaAccount[]>([]);
  const [data, setData] = useState<PaginatedOrders | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<{ baristas: BaristaAccount[] }>('/admin/baristas')
      .then((response) => setBaristas(response.baristas))
      .catch(() => setBaristas(mockBaristas));
  }, []);

  useEffect(() => {
    document.title = 'Transaksi — Admin All In Kopi';
  }, []);

  const range = useMemo(() => {
    const safeTo = to < from ? from : to;
    return { from: dayStartUtc(from), to: dayStartUtc(addDays(safeTo, 1)) };
  }, [from, to]);

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({
      from: range.from,
      to: range.to,
      limit: String(limit),
      offset: '0',
    });
    if (baristaId) params.set('baristaId', baristaId);
    if (method) params.set('paymentMethod', method);
    if (status) params.set('status', status);

    api
      .get<PaginatedOrders>(`/admin/orders?${params.toString()}`)
      .then((response) => {
        if (!cancelled) setData(response);
      })
      .catch(() => {
        if (!cancelled) {
          const mock = buildMockReport({
            period: 'custom',
            from: `${from}T00:00:00.000Z`,
            to: `${to}T23:59:59.999Z`,
            baristaId: baristaId || undefined,
            paymentMethod: method || undefined,
          });
          const filtered = status
            ? mock.orders.filter((o) => o.status === status)
            : mock.orders;
          setData({
            orders: filtered,
            total: filtered.length,
          });
          setError(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [range.from, range.to, baristaId, method, status, limit]);

  useEffect(() => load(), [load]);

  const hasFilters = Boolean(baristaId || method || status || from !== addDays(today, -29) || to !== today);

  function resetFilters() {
    setFrom(addDays(today, -29));
    setTo(today);
    setBaristaId('');
    setMethod('');
    setStatus('');
    setLimit(PAGE_SIZE);
  }

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Monitoring transaksi"
        description="Semua transaksi dari seluruh barista, termasuk cancel beserta alasannya."
        actions={
          <Button
            variant="secondary"
            onClick={load}
            leftIcon={<RefreshCw className="h-4 w-4" />}
            loading={loading}
          >
            Segarkan
          </Button>
        }
      />

      <div className="card-surface p-4">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1.1fr_1fr_1fr_auto]">
          <label className="text-xs font-semibold text-muted">
            Dari tanggal
            <input
              type="date"
              value={from}
              max={to}
              onChange={(event) => {
                setFrom(event.target.value);
                setLimit(PAGE_SIZE);
              }}
              className="mt-1 h-11 w-full rounded-xl border border-line px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand-100/70"
            />
          </label>
          <label className="text-xs font-semibold text-muted">
            Sampai tanggal
            <input
              type="date"
              value={to}
              min={from}
              max={today}
              onChange={(event) => {
                setTo(event.target.value);
                setLimit(PAGE_SIZE);
              }}
              className="mt-1 h-11 w-full rounded-xl border border-line px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand-100/70"
            />
          </label>
          <label className="text-xs font-semibold text-muted">
            Barista
            <select
              value={baristaId}
              onChange={(event) => {
                setBaristaId(event.target.value);
                setLimit(PAGE_SIZE);
              }}
              className={`mt-1 ${selectClass}`}
            >
              <option value="">Semua barista</option>
              {baristas.map((barista) => (
                <option key={barista.id} value={barista.id}>
                  {barista.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold text-muted">
            Metode
            <select
              value={method}
              onChange={(event) => {
                setMethod(event.target.value);
                setLimit(PAGE_SIZE);
              }}
              className={`mt-1 ${selectClass}`}
            >
              <option value="">Semua</option>
              <option value="cash">Cash</option>
              <option value="qris">QRIS</option>
            </select>
          </label>
          <label className="text-xs font-semibold text-muted">
            Status
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setLimit(PAGE_SIZE);
              }}
              className={`mt-1 ${selectClass}`}
            >
              <option value="">Semua</option>
              <option value="success">Sukses</option>
              <option value="void">Cancel</option>
            </select>
          </label>
          <div className="flex items-end">
            <Button
              variant="ghost"
              onClick={resetFilters}
              disabled={!hasFilters}
              leftIcon={<FilterX className="h-4 w-4" />}
              className="w-full sm:w-auto"
            >
              Reset
            </Button>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
      )}

      <div className="card-surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 sm:px-5">
          <div>
            <h2 className="text-base font-bold text-ink">Daftar transaksi</h2>
            <p className="text-xs text-muted">
              {data ? `${data.orders.length} dari ${data.total} transaksi` : 'Memuat data…'}
            </p>
          </div>
          {loading && <Spinner className="h-4 w-4" />}
        </div>

        {!data ? (
          <div className="space-y-2 p-4">
            {[0, 1, 2, 3, 4].map((row) => (
              <div key={row} className="h-12 animate-pulse rounded-lg bg-slate-100" />
            ))}
          </div>
        ) : data.orders.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="Tidak ada transaksi"
            description="Coba ubah rentang tanggal atau filter yang dipakai."
            action={
              hasFilters ? (
                <Button variant="secondary" onClick={resetFilters}>
                  Reset filter
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-left text-sm">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-4 py-2.5 font-bold sm:px-5">Invoice</th>
                    <th className="px-4 py-2.5 font-bold">Waktu</th>
                    <th className="px-4 py-2.5 font-bold">Barista</th>
                    <th className="px-4 py-2.5 font-bold">Detail item</th>
                    <th className="px-4 py-2.5 font-bold">Metode</th>
                    <th className="px-4 py-2.5 text-right font-bold">Total</th>
                    <th className="px-4 py-2.5 font-bold">Status</th>
                    <th className="px-4 py-2.5 font-bold sm:pr-5">Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.orders.map((order) => (
                    <tr key={order.id} className="align-top hover:bg-skysoft/50">
                      <td className="tnum whitespace-nowrap px-4 py-3 font-semibold text-ink sm:px-5">
                        {formatInvoiceCode(order.invoiceNumber, order.baristaName)}
                      </td>
                      <td className="tnum whitespace-nowrap px-4 py-3 text-muted">{dateTimeWib(order.createdAt)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-ink">{order.baristaName}</td>
                      <td className="max-w-[280px] px-4 py-3 text-xs leading-relaxed text-muted">
                        <p className="line-clamp-2">{itemSummary(order.items)}</p>
                      </td>
                      <td className="px-4 py-3">
                        <MethodBadge method={order.paymentMethod} />
                      </td>
                      <td className="tnum whitespace-nowrap px-4 py-3 text-right font-bold text-ink">
                        {rupiah(order.totalAmount)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="max-w-[220px] px-4 py-3 text-xs text-muted sm:pr-5">
                        {order.status === 'void' ? (
                          <span className="text-red-600">{order.voidReason ?? 'Tanpa alasan'}</span>
                        ) : order.paymentMethod === 'cash' && order.cashReceived !== null ? (
                          <span>
                            Diterima {rupiah(order.cashReceived)} · kembali {rupiah(order.changeAmount ?? 0)}
                          </span>
                        ) : (
                          <span>—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col items-center justify-between gap-3 border-t border-line px-4 py-3 sm:flex-row sm:px-5">
              <p className="text-xs text-muted">
                Menampilkan {data.orders.length} dari {data.total} transaksi.
              </p>
              {data.orders.length < data.total && (
                <Button variant="secondary" size="sm" onClick={() => setLimit((value) => value + PAGE_SIZE)}>
                  Muat {Math.min(PAGE_SIZE, data.total - data.orders.length)} lagi
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
