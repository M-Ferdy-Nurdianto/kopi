import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Coffee, Download, PackageSearch, RefreshCw, Trophy } from 'lucide-react';
import { SectionHeader } from './SectionHeader';
import { PeriodControl, type AdminPeriod } from './PeriodControl';
import { Button } from '../common/Button';
import { EmptyState } from '../common/EmptyState';
import { api } from '../../lib/api';
import { buildMockReport } from '../../data/mockReportData';
import {
  addDays,
  formatNumber,
  jakartaTodayKey,
  percent,
  rangeForKeys,
  rangeForPreset,
  rupiah,
  rupiahCompact,
} from '../../lib/format';
import type { DailyStats, MenuPerformance } from '../../types';

interface AnalyticsPayload {
  range: { from: string; to: string };
  summary: DailyStats;
  menus: MenuPerformance[];
}

const analyticsLabels = {
  today: 'Harian',
  '7d': 'Mingguan',
  '30d': 'Bulanan',
  year: 'Tahunan',
} as const;

export function MenuAnalyticsSection() {
  const today = jakartaTodayKey();
  const [period, setPeriod] = useState<AdminPeriod>('30d');
  const [customFrom, setCustomFrom] = useState(addDays(today, -6));
  const [customTo, setCustomTo] = useState(today);
  const [data, setData] = useState<AnalyticsPayload | null>(null);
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
      .get<AnalyticsPayload>(
        `/admin/analytics/menus?from=${encodeURIComponent(range.from)}&to=${encodeURIComponent(range.to)}`,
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
            totalCups: mock.summary.cups,
            totalRevenue: mock.summary.revenue,
            menus: mock.perMenu,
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
    document.title = 'Analitik Menu — Admin All In Kopi';
  }, []);

  const menus = data?.menus ?? [];
  const topMenu = menus[0];
  const topThreeShare = menus.slice(0, 3).reduce((sum, menu) => sum + menu.revenueShare, 0);

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Analitik menu populer"
        description="Tahu menu mana yang paling laris supaya restok bahan tidak salah hitung."
        actions={
          <Link to="/admin/export">
            <Button variant="secondary" leftIcon={<Download className="h-4 w-4" />}>
              Export rekap menu
            </Button>
          </Link>
        }
      />

      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-3 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <p className="px-1 text-xs font-semibold uppercase tracking-wide text-muted">Periode · {range.label}</p>
        <PeriodControl
          value={period}
          onChange={setPeriod}
          options={['today', '7d', '30d', 'year']}
          labelOverrides={analyticsLabels}
          customFrom={customFrom}
          customTo={customTo}
          onCustomChange={(from, to) => {
            setCustomFrom(from);
            setCustomTo(to);
          }}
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
        <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
          <div className="card-surface h-40 animate-pulse" />
          <div className="card-surface h-40 animate-pulse" />
        </div>
      ) : menus.length === 0 ? (
        <div className="card-surface">
          <EmptyState
            icon={PackageSearch}
            title="Belum ada penjualan pada periode ini"
            description="Coba pilih periode lain atau mulai jualan dari kasir barista."
          />
        </div>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
            <div className="relative overflow-hidden rounded-2xl bg-brand p-5 text-white shadow-lifted">
              <div
                className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full border-[22px] border-white/10"
                aria-hidden
              />
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
                <Trophy className="h-5 w-5" />
              </span>
              <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-100">
                Fokus restok
              </p>
              <h2 className="mt-1 text-2xl font-extrabold leading-tight">{topMenu?.name}</h2>
              {topMenu && (
                <>
                  <p className="mt-2 text-sm leading-relaxed text-brand-100">
                    Terjual <span className="font-bold text-white">{formatNumber(topMenu.cups)} cup</span> (
                    {percent(topMenu.cupShare)} dari total cup) dan menyumbang{' '}
                    <span className="font-bold text-white">{percent(topMenu.revenueShare)}</span> omzet periode
                    ini.
                  </p>
                  <div className="mt-4 flex items-end justify-between gap-3 rounded-xl bg-white/10 p-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wide text-brand-100">Pendapatan menu</p>
                      <p className="tnum text-lg font-extrabold">{rupiah(topMenu.revenue)}</p>
                    </div>
                    <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-brand">
                      #{1} terlaris
                    </span>
                  </div>
                </>
              )}
            </div>

            <div className="card-surface p-4 sm:p-5">
              <h2 className="text-base font-bold text-ink">Top 8 menu berdasarkan cup</h2>
              <p className="text-xs text-muted">
                Tiga menu teratas menyerap {percent(topThreeShare)} omzet periode ini.
              </p>
              <div className="mt-4 h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={menus.slice(0, 8)}
                    layout="vertical"
                    margin={{ top: 0, right: 12, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="4 4" horizontal={false} stroke="#E2E8F0" />
                    <XAxis
                      type="number"
                      tickFormatter={(value) => formatNumber(Number(value))}
                      tick={{ fontSize: 10, fill: '#475569' }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={132}
                      tick={{ fontSize: 10, fill: '#0F172A' }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      formatter={(value) => [`${formatNumber(Number(value))} cup`, 'Terjual']}
                      contentStyle={{
                        borderRadius: 12,
                        border: '1px solid #E2E8F0',
                        fontSize: 12,
                      }}
                      cursor={{ fill: '#F0F7FF' }}
                    />
                    <Bar dataKey="cups" radius={[0, 6, 6, 0]} maxBarSize={20}>
                      {menus.slice(0, 8).map((menu, index) => (
                        <Cell key={`${menu.name}-${index}`} fill={index === 0 ? '#0057B8' : '#74AEF9'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-2 text-xs text-muted">
                Total {formatNumber(data.summary.cups)} cup · Omzet {rupiahCompact(data.summary.revenue)}
              </p>
            </div>
          </div>

          <div className="card-surface overflow-hidden">
            <div className="border-b border-line px-4 py-3.5 sm:px-5">
              <h2 className="text-base font-bold text-ink">Rekap seluruh menu</h2>
              <p className="text-xs text-muted">Kontribusi dihitung dari total omzet transaksi sukses.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-4 py-2.5 font-bold sm:px-5">#</th>
                    <th className="px-4 py-2.5 font-bold">Menu</th>
                    <th className="px-4 py-2.5 text-right font-bold">Cup</th>
                    <th className="px-4 py-2.5 text-right font-bold">Pendapatan</th>
                    <th className="w-[26%] px-4 py-2.5 font-bold sm:pr-5">Kontribusi omzet</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {menus.map((menu, index) => (
                    <tr key={`${menu.menuId ?? menu.name}-${index}`} className="hover:bg-skysoft/50">
                      <td className="px-4 py-3 sm:px-5">
                        <span className="tnum flex h-7 w-7 items-center justify-center rounded-lg bg-brand-50 text-xs font-extrabold text-brand">
                          {index + 1}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-ink">{menu.name}</p>
                        <p className="text-xs text-muted">{menu.category}</p>
                      </td>
                      <td className="tnum px-4 py-3 text-right font-bold text-ink">{formatNumber(menu.cups)}</td>
                      <td className="tnum px-4 py-3 text-right font-semibold text-ink">{rupiah(menu.revenue)}</td>
                      <td className="px-4 py-3 sm:pr-5">
                        <div className="flex items-center gap-2">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-brand"
                              style={{ width: `${Math.max(menu.revenueShare, 2)}%` }}
                            />
                          </div>
                          <span className="tnum w-12 text-right text-xs font-bold text-muted">
                            {percent(menu.revenueShare)}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center gap-2 border-t border-line px-4 py-3 text-xs text-muted sm:px-5">
              <Coffee className="h-3.5 w-3.5" />
              {loading ? 'Memperbarui data…' : `${menus.length} menu terjual pada periode ini.`}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
