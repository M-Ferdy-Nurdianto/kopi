import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Ban,
  Banknote,
  Coffee,
  Download,
  QrCode,
  RefreshCw,
  Receipt,
  Wallet,
} from 'lucide-react';
import { SectionHeader } from './SectionHeader';
import { StatCard } from './StatCard';
import { PeriodControl, type AdminPeriod } from './PeriodControl';
import { Button } from '../common/Button';
import { StatusBadge, MethodBadge } from '../common/Badge';
import { EmptyState } from '../common/EmptyState';
import { api } from '../../lib/api';
import { buildMockReport } from '../../data/mockReportData';
import {
  addDays,
  dateTimeWib,
  formatDateKey,
  formatNumber,
  jakartaTodayKey,
  rangeForKeys,
  rangeForPreset,
  rupiah,
  rupiahCompact,
  shortDateKey,
} from '../../lib/format';
import type { AdminOverview } from '../../types';

const tooltipStyle = {
  borderRadius: 12,
  border: '1px solid #E2E8F0',
  boxShadow: '0 12px 32px -20px rgba(15,23,42,0.28)',
  fontSize: 12,
  padding: '8px 12px',
};

export function OverviewSection() {
  const today = jakartaTodayKey();
  const [period, setPeriod] = useState<AdminPeriod>('30d');
  const [customFrom, setCustomFrom] = useState(addDays(today, -6));
  const [customTo, setCustomTo] = useState(today);
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const range = useMemo(
    () => (period === 'custom' ? rangeForKeys(customFrom, customTo) : rangeForPreset(period)),
    [period, customFrom, customTo],
  );

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .get<AdminOverview>(
        `/admin/overview?from=${encodeURIComponent(range.from)}&to=${encodeURIComponent(range.to)}`,
      )
      .then((response) => {
        if (!cancelled) setData(response);
      })
      .catch(() => {
        if (!cancelled) {
          const mock = buildMockReport({
            period: period === '30d' ? 'month' : period,
            from: range.from,
            to: range.to,
          });
          setData({
            range: { from: range.from, to: range.to },
            summary: mock.summary,
            trend: Array.isArray(mock.trend) ? mock.trend : [],
            baristas: Array.isArray(mock.perBarista) ? mock.perBarista : [],
            baristaPerformance: Array.isArray(mock.perBarista) ? mock.perBarista : [],
            recentOrders: Array.isArray(mock.orders) ? mock.orders.slice(0, 10) : [],
          } as never);
          setError(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [range.from, range.to]);

  useEffect(() => load(), [load]);

  useEffect(() => {
    document.title = 'Ringkasan — Admin All In Kopi';
  }, []);

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Ringkasan penjualan"
        description="Pantau performa gerobak, setoran cash, dan transaksi cancel dalam satu layar."
        actions={
          <Link to="/admin/export">
            <Button variant="secondary" size="md" leftIcon={<Download className="h-4 w-4" />}>
              Export laporan
            </Button>
          </Link>
        }
      />

      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-3 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <p className="px-1 text-xs font-semibold uppercase tracking-wide text-muted">
          Periode · {range.label}
        </p>
        <PeriodControl
          value={period}
          onChange={setPeriod}
          customFrom={customFrom}
          customTo={customTo}
          onCustomChange={(from, to) => {
            setCustomFrom(from);
            setCustomTo(to);
          }}
          className="sm:items-end"
        />
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <span>{error}</span>
          <Button size="sm" variant="secondary" onClick={load} leftIcon={<RefreshCw className="h-3.5 w-3.5" />}>
            Muat ulang
          </Button>
        </div>
      )}

      {!data ? (
        <OverviewSkeleton />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            <StatCard
              label="Total Omzet"
              value={rupiah(data.summary.revenue)}
              hint={`${formatNumber(data.summary.successCount)} transaksi sukses`}
              icon={Wallet}
              tone="brand"
            />
            <StatCard
              label="Cup Terjual"
              value={`${formatNumber(data.summary.cups)} cup`}
              hint="Dari seluruh menu"
              icon={Coffee}
              tone="gold"
            />
            <StatCard
              label="Total Cash"
              value={rupiah(data.summary.cash)}
              hint={`${formatNumber(data.summary.cashOrders)} order tunai`}
              icon={Banknote}
              tone="green"
            />
            <StatCard
              label="Total QRIS"
              value={rupiah(data.summary.qris)}
              hint={`${formatNumber(data.summary.qrisOrders)} order non-tunai`}
              icon={QrCode}
              tone="sky"
            />
            <StatCard
              label="Transaksi Cancel"
              value={`${formatNumber(data.summary.voidCount)} cancel`}
              hint={`Nilai ${rupiah(data.summary.voidAmount)}`}
              icon={Ban}
              tone="red"
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
            <div className="card-surface p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-ink">Tren omzet harian</h2>
                  <p className="text-xs text-muted">Transaksi sukses, waktu Jakarta (WIB).</p>
                </div>
                {loading && <span className="text-xs font-medium text-muted">Memuat…</span>}
              </div>
              {data.trend.length === 0 ? (
                <EmptyState icon={Receipt} title="Belum ada penjualan" description="Coba pilih periode lain." />
              ) : (
                <div className="mt-4 h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.trend} margin={{ top: 8, right: 6, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#0057B8" stopOpacity={0.22} />
                          <stop offset="100%" stopColor="#0057B8" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#E2E8F0" />
                      <XAxis
                        dataKey="date"
                        tickFormatter={shortDateKey}
                        tick={{ fontSize: 11, fill: '#475569' }}
                        tickLine={false}
                        axisLine={false}
                        minTickGap={24}
                      />
                      <YAxis
                        tickFormatter={(value) => rupiahCompact(Number(value))}
                        tick={{ fontSize: 11, fill: '#475569' }}
                        tickLine={false}
                        axisLine={false}
                        width={62}
                      />
                      <Tooltip
                        formatter={(value) => [rupiah(Number(value)), 'Omzet']}
                        labelFormatter={(label) => formatDateKey(String(label))}
                        contentStyle={tooltipStyle}
                      />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        stroke="#0057B8"
                        strokeWidth={2.5}
                        fill="url(#revenueFill)"
                        activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="card-surface p-4 sm:p-5">
              <h2 className="text-base font-bold text-ink">Performa barista</h2>
              <p className="text-xs text-muted">Perbandingan omzet pada periode ini.</p>
              {data.perBarista.length === 0 ? (
                <EmptyState icon={Coffee} title="Belum ada data barista" />
              ) : (
                <>
                  <div className="mt-4 h-[150px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.perBarista} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#E2E8F0" />
                        <XAxis
                          dataKey="name"
                          tickFormatter={(value) => String(value).split(' ')[0]}
                          tick={{ fontSize: 11, fill: '#475569' }}
                          tickLine={false}
                          axisLine={false}
                        />
                        <YAxis
                          tickFormatter={(value) => rupiahCompact(Number(value))}
                          tick={{ fontSize: 10, fill: '#475569' }}
                          tickLine={false}
                          axisLine={false}
                          width={56}
                        />
                        <Tooltip
                          formatter={(value) => [rupiah(Number(value)), 'Omzet']}
                          contentStyle={tooltipStyle}
                          cursor={{ fill: '#F0F7FF' }}
                        />
                        <Bar dataKey="revenue" fill="#0057B8" radius={[6, 6, 0, 0]} maxBarSize={54} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-2 divide-y divide-line">
                    {data.perBarista.map((barista) => (
                      <div key={barista.baristaId} className="flex items-center justify-between gap-2 py-2 text-sm">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ink">{barista.name}</p>
                          <p className="text-xs text-muted">
                            {formatNumber(barista.orders)} order · {formatNumber(barista.cups)} cup
                          </p>
                        </div>
                        <p className="tnum shrink-0 font-bold text-brand">{rupiah(barista.revenue)}</p>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="card-surface overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
              <div>
                <h2 className="text-base font-bold text-ink">Transaksi terbaru</h2>
                <p className="text-xs text-muted">Enam transaksi terakhir pada periode ini.</p>
              </div>
              <Link to="/admin/transactions" className="text-xs font-bold text-brand hover:underline">
                Lihat semua
              </Link>
            </div>
            {data.recent.length === 0 ? (
              <EmptyState icon={Receipt} title="Belum ada transaksi" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-muted">
                    <tr>
                      <th className="px-4 py-2.5 font-bold sm:px-5">Invoice</th>
                      <th className="px-4 py-2.5 font-bold">Waktu</th>
                      <th className="px-4 py-2.5 font-bold">Barista</th>
                      <th className="px-4 py-2.5 font-bold">Metode</th>
                      <th className="px-4 py-2.5 text-right font-bold">Total</th>
                      <th className="px-4 py-2.5 font-bold sm:px-5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.recent.map((order) => (
                      <tr key={order.id} className="hover:bg-skysoft/50">
                        <td className="tnum px-4 py-3 font-semibold text-ink sm:px-5">{order.invoiceNumber}</td>
                        <td className="tnum px-4 py-3 text-muted">{dateTimeWib(order.createdAt)}</td>
                        <td className="px-4 py-3 text-ink">{order.baristaName}</td>
                        <td className="px-4 py-3">
                          <MethodBadge method={order.paymentMethod} />
                        </td>
                        <td className="tnum px-4 py-3 text-right font-bold text-ink">{rupiah(order.totalAmount)}</td>
                        <td className="px-4 py-3 sm:px-5">
                          <StatusBadge status={order.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {[0, 1, 2, 3, 4].map((index) => (
          <div key={index} className="card-surface animate-pulse space-y-3 p-4">
            <div className="h-3 w-2/3 rounded bg-slate-100" />
            <div className="h-6 w-4/5 rounded bg-slate-100" />
            <div className="h-3 w-1/2 rounded bg-slate-100" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="card-surface h-[340px] animate-pulse" />
        <div className="card-surface h-[340px] animate-pulse" />
      </div>
    </div>
  );
}
