import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  RefreshCw,
  Table2,
} from 'lucide-react';
import { SectionHeader } from './SectionHeader';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { Spinner } from '../common/Spinner';
import { useToast } from '../../contexts/ToastContext';
import { api, downloadFile, errorMessage } from '../../lib/api';
import { buildReportFilename } from '../../lib/reportFilename';
import { buildMockReport, mockBaristas } from '../../data/mockReportData';
import {
  addDays,
  formatDateKey,
  formatNumber,
  jakartaTodayKey,
  percent,
  rangeForKeys,
  rangeForPreset,
  rupiah,
} from '../../lib/format';
import type { BaristaAccount, ReportData } from '../../types';

type ExportPeriod = 'today' | '7d' | 'month' | 'year' | 'custom';

const periodOptions: Array<{ value: ExportPeriod; label: string }> = [
  { value: 'today', label: 'Harian' },
  { value: '7d', label: 'Mingguan' },
  { value: 'month', label: 'Bulanan' },
  { value: 'year', label: 'Tahunan' },
  { value: 'custom', label: 'Custom' },
];

const selectClass =
  'h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand-100/70';

const sheetNotes = [
  { icon: Table2, title: 'Ringkasan', text: 'Header periode, ringkasan finansial, dan tren penjualan.' },
  { icon: BarChart3, title: 'Rekap Barista', text: 'Perbandingan order, cup, cash, QRIS, dan omzet tiap barista.' },
  { icon: FileSpreadsheet, title: 'Rekap Menu', text: 'Menu populer lengkap dengan kontribusi omzet.' },
  { icon: FileText, title: 'Log Transaksi', text: 'Seluruh transaksi rinci, termasuk cancel beserta alasannya.' },
];

export function ExportSection() {
  const { toast } = useToast();
  const today = jakartaTodayKey();
  const [period, setPeriod] = useState<ExportPeriod>('month');
  const [customFrom, setCustomFrom] = useState(addDays(today, -6));
  const [customTo, setCustomTo] = useState(today);
  const [baristaId, setBaristaId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [baristas, setBaristas] = useState<BaristaAccount[]>([]);
  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<'excel' | 'pdf' | null>(null);
  const [perBaristaOpen, setPerBaristaOpen] = useState(false);
  const [exportModalType, setExportModalType] = useState<'pdf' | 'excel' | null>(null);
  const [exportPeriod, setExportPeriod] = useState<ExportPeriod>('month');
  const [exportBaristaId, setExportBaristaId] = useState('');
  const [exportPaymentMethod, setExportPaymentMethod] = useState('');
  const [exportIncludeDetails, setExportIncludeDetails] = useState(true);
  const [exportCustomFrom, setExportCustomFrom] = useState(addDays(today, -6));
  const [exportCustomTo, setExportCustomTo] = useState(today);

  const range = useMemo(
    () =>
      period === 'custom'
        ? rangeForKeys(customFrom, customTo)
        : rangeForPreset(period === 'month' ? 'month' : period === 'year' ? 'year' : period),
    [period, customFrom, customTo],
  );

  useEffect(() => {
    setBaristas(mockBaristas);
  }, []);

  useEffect(() => {
    document.title = 'Export Laporan — Admin All In Kopi';
  }, []);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    setReport(
      buildMockReport({
        period,
        from: range.from,
        to: range.to,
        baristaId: baristaId || undefined,
        paymentMethod: paymentMethod || undefined,
      }),
    );
    setLoading(false);
  }, [period, range.from, range.to, baristaId, paymentMethod]);

  useEffect(() => load(), [load]);

  function openExportModal(type: 'pdf' | 'excel') {
    setExportPeriod(period);
    setExportBaristaId(baristaId);
    setExportPaymentMethod(paymentMethod);
    setExportCustomFrom(customFrom);
    setExportCustomTo(customTo);
    setExportIncludeDetails(true);
    setExportModalType(type);
  }

  async function handleExcel(overrides?: {
    period?: ExportPeriod;
    baristaId?: string;
    paymentMethod?: string;
    customFrom?: string;
    customTo?: string;
  }) {
    setDownloading('excel');
    try {
      const activePeriod = overrides?.period ?? period;
      const activeBaristaId = overrides?.baristaId !== undefined ? overrides.baristaId : baristaId;
      const activePayment = overrides?.paymentMethod !== undefined ? overrides.paymentMethod : paymentMethod;
      const activeFrom = overrides?.customFrom ?? customFrom;
      const activeTo = overrides?.customTo ?? customTo;
      const activeRange =
        activePeriod === 'custom'
          ? rangeForKeys(activeFrom, activeTo)
          : rangeForPreset(activePeriod === 'month' ? 'month' : activePeriod === 'year' ? 'year' : activePeriod);
      const params = new URLSearchParams({ from: activeRange.from, to: activeRange.to });
      if (activeBaristaId) params.set('baristaId', activeBaristaId);
      if (activePayment) params.set('paymentMethod', activePayment);

      const selectedBarista = baristas.find((b) => b.id === activeBaristaId);
      const filename = buildReportFilename({
        period: activePeriod,
        fromDate: activeRange.from.slice(0, 10),
        toDate: activeRange.to.slice(0, 10),
        baristaName: selectedBarista?.name,
        paymentMethod: activePayment,
        ext: 'xlsx',
      });
      await downloadFile(`/admin/reports/excel?${params.toString()}`, filename);
      toast('File Excel berhasil diunduh.', 'success');
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setDownloading(null);
    }
  }

  async function handlePdf(overrides?: {
    period?: ExportPeriod;
    baristaId?: string;
    paymentMethod?: string;
    includeDetails?: boolean;
    customFrom?: string;
    customTo?: string;
  }) {
    if (!report) return;
    setDownloading('pdf');
    try {
      // Loaded on demand: keeps the admin bundle light for users who only
      // browse dashboards and never generate a PDF.
      const { buildReportPdf } = await import('../../lib/exportPdf');
      const activePeriod = overrides?.period ?? period;
      const activeBaristaId = overrides?.baristaId !== undefined ? overrides.baristaId : baristaId;
      const activePayment = overrides?.paymentMethod !== undefined ? overrides.paymentMethod : paymentMethod;
      const activeFrom = overrides?.customFrom ?? customFrom;
      const activeTo = overrides?.customTo ?? customTo;
      const activeRange =
        activePeriod === 'custom'
          ? rangeForKeys(activeFrom, activeTo)
          : rangeForPreset(activePeriod === 'month' ? 'month' : activePeriod === 'year' ? 'year' : activePeriod);

      let targetReport = report;
      if (
        overrides?.period !== undefined ||
        overrides?.baristaId !== undefined ||
        overrides?.paymentMethod !== undefined
      ) {
        const params = new URLSearchParams({ from: activeRange.from, to: activeRange.to });
        if (activeBaristaId) params.set('baristaId', activeBaristaId);
        if (activePayment) params.set('paymentMethod', activePayment);
        try {
          const res = await api.get<{ report: ReportData }>(`/admin/reports/data?${params.toString()}`);
          targetReport = res.report;
        } catch {
          targetReport = buildMockReport({
            period: activePeriod,
            from: activeRange.from,
            to: activeRange.to,
            baristaId: activeBaristaId || undefined,
            paymentMethod: activePayment || undefined,
          });
        }
      }

      const selectedBarista = baristas.find((b) => b.id === activeBaristaId);
      const filename = buildReportFilename({
        period: activePeriod,
        fromDate: activeRange.from.slice(0, 10),
        toDate: activeRange.to.slice(0, 10),
        baristaName: selectedBarista?.name,
        paymentMethod: activePayment,
        ext: 'pdf',
      });
      const shouldIncludeDetails =
        overrides?.includeDetails !== undefined ? overrides.includeDetails : true;
      const reportTitles: Record<ExportPeriod, string> = {
        today: 'LAPORAN HARIAN',
        '7d': 'LAPORAN MINGGUAN',
        month: 'LAPORAN BULANAN',
        year: 'LAPORAN TAHUNAN',
        custom: 'LAPORAN CUSTOM',
      };
      buildReportPdf(targetReport, filename, shouldIncludeDetails, reportTitles[activePeriod]);
      toast('PDF siap disimpan atau dicetak.', 'success');
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setDownloading(null);
    }
  }

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Export laporan"
        description="Unduh rekap penjualan siap cetak untuk pembukuan, evaluasi menu, dan setoran harian."
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setPeriod('today');
                setBaristaId('');
                handlePdf({ period: 'today', baristaId: '' });
              }}
              loading={downloading === 'pdf' && period === 'today' && !baristaId}
              disabled={loading || !report}
              leftIcon={<Download className="h-4 w-4 text-brand" />}
            >
              Rekap Harian (All Barista)
            </Button>
            <Button
              variant="secondary"
              onClick={() => setPerBaristaOpen(true)}
              loading={downloading === 'pdf' && period === 'today' && Boolean(baristaId)}
              disabled={loading || !report}
              leftIcon={<Download className="h-4 w-4 text-brand" />}
            >
              Rekap Harian (Per Barista)
            </Button>
            <Button
              variant="secondary"
              onClick={() => openExportModal('excel')}
              loading={downloading === 'excel'}
              disabled={loading || !report}
              leftIcon={<FileSpreadsheet className="h-4 w-4 text-green-700" />}
            >
              Unduh Excel
            </Button>
            <Button
              onClick={() => openExportModal('pdf')}
              loading={downloading === 'pdf'}
              disabled={loading || !report}
              leftIcon={<FileText className="h-4 w-4" />}
            >
              Unduh PDF
            </Button>
          </>
        }
      />

      <div className="card-surface p-4 sm:p-5">
        <div className="mb-4 flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand">
            <Filter className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-ink">Filter laporan</h2>
            <p className="text-xs text-muted">Filter berlaku untuk Excel dan PDF.</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Periode</p>
            <div className="scrollbar-none flex gap-1.5 overflow-x-auto pb-0.5">
              {periodOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setPeriod(option.value)}
                  aria-pressed={period === option.value}
                  className={`shrink-0 rounded-lg border px-3.5 py-2 text-xs font-bold transition-colors sm:text-sm ${
                    period === option.value
                      ? 'border-brand bg-brand text-white'
                      : 'border-line bg-white text-muted hover:border-brand-200 hover:text-ink'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {period === 'custom' && (
            <div className="grid gap-3 rounded-xl border border-line bg-slate-50/60 p-3 sm:grid-cols-2">
              <label className="text-xs font-semibold text-muted">
                Dari tanggal
                <input
                  type="date"
                  value={customFrom}
                  max={customTo || today}
                  onChange={(event) => setCustomFrom(event.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand-100/70"
                />
              </label>
              <label className="text-xs font-semibold text-muted">
                Sampai tanggal
                <input
                  type="date"
                  value={customTo}
                  min={customFrom}
                  max={today}
                  onChange={(event) => setCustomTo(event.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand-100/70"
                />
              </label>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-muted">
              Barista
              <select value={baristaId} onChange={(event) => setBaristaId(event.target.value)} className={`mt-1 ${selectClass}`}>
                <option value="">Semua barista</option>
                {baristas.map((barista) => (
                  <option key={barista.id} value={barista.id}>
                    {barista.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold text-muted">
              Metode pembayaran
              <select
                value={paymentMethod}
                onChange={(event) => setPaymentMethod(event.target.value)}
                className={`mt-1 ${selectClass}`}
              >
                <option value="">Semua metode</option>
                <option value="cash">Cash</option>
                <option value="qris">QRIS</option>
              </select>
            </label>
          </div>

          <p className="flex items-center gap-1.5 text-xs text-muted">
            <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />
            Periode aktif: <span className="font-semibold text-ink">{range.label}</span>
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <span>{error}</span>
          <Button size="sm" variant="secondary" onClick={load} leftIcon={<RefreshCw className="h-3.5 w-3.5" />}>
            Muat ulang
          </Button>
        </div>
      )}

      {!report ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-line bg-white py-16 text-sm text-muted">
          <Spinner /> Menyiapkan pratinjau laporan…
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <PreviewStat label="Omzet" value={rupiah(report.summary.revenue)} accent />
            <PreviewStat label="Cup terjual" value={`${formatNumber(report.summary.cups)} cup`} />
            <PreviewStat label="Order sukses" value={formatNumber(report.summary.successCount)} />
            <PreviewStat label="Cancel" value={formatNumber(report.summary.voidCount)} />
            <PreviewStat label="Cash" value={rupiah(report.summary.cash)} />
            <PreviewStat label="QRIS" value={rupiah(report.summary.qris)} />
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="card-surface overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
                <div>
                  <h2 className="text-base font-bold text-ink">Menu populer periode ini</h2>
                  <p className="text-xs text-muted">
                    {report.perMenu.length} menu terjual · kontribusi dari total omzet sukses.
                  </p>
                </div>
                <span className="rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand">
                  Top 5
                </span>
              </div>
              {report.perMenu.length === 0 ? (
                <p className="px-5 py-10 text-center text-sm text-muted">
                  Belum ada menu terjual pada periode ini.
                </p>
              ) : (
                <ul className="divide-y divide-line">
                  {report.perMenu.slice(0, 5).map((menu, index) => (
                    <li key={`${menu.menuId ?? menu.name}-${index}`} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                      <span className="tnum flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-xs font-extrabold text-brand">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink">{menu.name}</p>
                        <p className="text-xs text-muted">
                          {menu.category} · {formatNumber(menu.cups)} cup
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="tnum text-sm font-bold text-ink">{rupiah(menu.revenue)}</p>
                        <p className="tnum text-[11px] text-muted">{percent(menu.revenueShare)} omzet</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <div className="border-t border-line px-4 py-2.5 text-[11px] text-muted sm:px-5">
                Rekap menu lengkap tersedia di file Excel &amp; PDF.
              </div>
            </div>

            <div className="space-y-4">
              <div className="card-surface p-4 sm:p-5">
                <h2 className="text-base font-bold text-ink">Isi file export</h2>
                <p className="text-xs text-muted">Excel 4 sheet, PDF siap cetak A4 landscape.</p>
                <ul className="mt-3 space-y-2.5">
                  {sheetNotes.map(({ icon: Icon, title, text }) => (
                    <li key={title} className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-green-50 text-green-700">
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div>
                        <p className="text-xs font-bold text-ink">{title}</p>
                        <p className="text-[11px] leading-snug text-muted">{text}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-brand-100 bg-brand-50/60 p-4">
                <p className="text-xs font-bold text-brand-900">Cakupan laporan</p>
                <dl className="mt-2 space-y-1.5 text-xs text-brand-800">
                  <div className="flex items-center justify-between gap-3">
                    <dt>Periode</dt>
                    <dd className="text-right font-semibold">{report.meta.periodLabel}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt>Barista</dt>
                    <dd className="text-right font-semibold">
                      {report.meta.baristaName ?? 'Semua barista'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt>Metode</dt>
                    <dd className="text-right font-semibold">{report.meta.paymentLabel}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt>Transaksi</dt>
                    <dd className="text-right font-semibold">
                      {formatNumber(report.orders.length)} baris log
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>

          {!baristaId && report.perBarista.length > 0 && (
            <div className="card-surface overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
                <div>
                  <h2 className="text-base font-bold text-ink">Rekap per barista</h2>
                  <p className="text-xs text-muted">
                    Ringkasan ini ikut tercetak di Excel dan PDF saat mode semua barista.
                  </p>
                </div>
                <Download className="h-4 w-4 text-muted" />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-muted">
                    <tr>
                      <th className="px-4 py-2.5 font-bold sm:px-5">Barista</th>
                      <th className="px-4 py-2.5 text-right font-bold">Order</th>
                      <th className="px-4 py-2.5 text-right font-bold">Cup</th>
                      <th className="px-4 py-2.5 text-right font-bold">Cash</th>
                      <th className="px-4 py-2.5 text-right font-bold">QRIS</th>
                      <th className="px-4 py-2.5 text-right font-bold sm:pr-5">Omzet</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {report.perBarista.map((barista) => (
                      <tr key={barista.baristaId} className="hover:bg-skysoft/50">
                        <td className="px-4 py-3 font-semibold text-ink sm:px-5">{barista.name}</td>
                        <td className="tnum px-4 py-3 text-right text-muted">{formatNumber(barista.orders)}</td>
                        <td className="tnum px-4 py-3 text-right text-muted">{formatNumber(barista.cups)}</td>
                        <td className="tnum px-4 py-3 text-right text-muted">{rupiah(barista.cash)}</td>
                        <td className="tnum px-4 py-3 text-right text-muted">{rupiah(barista.qris)}</td>
                        <td className="tnum px-4 py-3 text-right font-bold text-ink sm:pr-5">
                          {rupiah(barista.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
            <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />
            Laporan memakai snapshot nama &amp; harga menu, jadi riwayat tetap akurat walau menu berubah.
            <span className="font-semibold text-ink">
              Dicetak {report.meta.printedAt} · {formatDateKey(range.from.slice(0, 10))}
            </span>
          </p>
        </>
      )}
      <Modal
        open={perBaristaOpen}
        onClose={() => setPerBaristaOpen(false)}
        title="Pilih Barista"
        description="Pilih barista untuk mengunduh rekap harian (PDF)."
        size="sm"
      >
        <div className="space-y-2">
          {baristas.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted">Belum ada data barista.</p>
          ) : (
            baristas.map((barista) => (
              <button
                key={barista.id}
                type="button"
                onClick={() => {
                  setBaristaId(barista.id);
                  setPeriod('today');
                  setPerBaristaOpen(false);
                  handlePdf({ period: 'today', baristaId: barista.id });
                }}
                className="flex w-full items-center justify-between rounded-xl border border-line bg-white px-4 py-3 text-left transition-colors hover:border-brand/40 hover:bg-[#F0F7FF]"
              >
                <div>
                  <p className="text-sm font-bold text-ink">{barista.name}</p>
                  <p className="text-xs text-muted">@{barista.username}</p>
                </div>
                <Download className="h-4 w-4 text-brand" />
              </button>
            ))
          )}
        </div>
      </Modal>
      <Modal
        open={Boolean(exportModalType)}
        onClose={() => setExportModalType(null)}
        title={exportModalType === 'excel' ? 'Opsi Unduh Excel' : 'Opsi Unduh PDF'}
        description="Atur periode, cakupan barista, dan detail transaksi sebelum mengunduh."
        size="md"
      >
        <div className="space-y-5">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Periode</p>
            <div className="flex flex-wrap gap-2">
              {periodOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setExportPeriod(option.value)}
                  className={`rounded-lg border px-3.5 py-2 text-xs font-bold transition-colors sm:text-sm ${
                    exportPeriod === option.value
                      ? 'border-brand bg-brand text-white'
                      : 'border-line bg-white text-muted hover:border-brand-200 hover:text-ink'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {exportPeriod === 'custom' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-ink">Dari tanggal</label>
                <input
                  type="date"
                  value={exportCustomFrom}
                  onChange={(e) => setExportCustomFrom(e.target.value)}
                  className={selectClass}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-ink">Sampai tanggal</label>
                <input
                  type="date"
                  value={exportCustomTo}
                  onChange={(e) => setExportCustomTo(e.target.value)}
                  className={selectClass}
                />
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-ink">Cakupan Barista</label>
              <select
                value={exportBaristaId}
                onChange={(e) => setExportBaristaId(e.target.value)}
                className={selectClass}
              >
                <option value="">Semua barista</option>
                {baristas.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-ink">Metode Pembayaran</label>
              <select
                value={exportPaymentMethod}
                onChange={(e) => setExportPaymentMethod(e.target.value)}
                className={selectClass}
              >
                <option value="">Semua metode</option>
                <option value="cash">Cash</option>
                <option value="qris">QRIS</option>
              </select>
            </div>
          </div>

          {exportModalType === 'pdf' && exportPeriod !== 'today' && (
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-line bg-slate-50/70 px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-ink">Sertakan detail transaksi</p>
                <p className="text-xs text-muted">
                  Opsional untuk Mingguan hingga Tahunan. Matikan jika hanya butuh ringkasan &amp; rekap.
                </p>
              </div>
              <input
                type="checkbox"
                checked={exportIncludeDetails}
                onChange={(e) => setExportIncludeDetails(e.target.checked)}
                className="h-4 w-4 rounded border-line text-brand focus:ring-brand"
              />
            </label>
          )}

          <div className="mt-6 flex justify-end gap-3 border-t border-slate-200 pt-5">
            <Button variant="secondary" className="px-5 py-2.5" onClick={() => setExportModalType(null)}>
              Batal
            </Button>
            <Button
              className="px-5 py-2.5"
              loading={downloading === exportModalType}
              onClick={async () => {
                const type = exportModalType;
                setExportModalType(null);
                if (type === 'excel') {
                  await handleExcel({
                    period: exportPeriod,
                    baristaId: exportBaristaId,
                    paymentMethod: exportPaymentMethod,
                    customFrom: exportCustomFrom,
                    customTo: exportCustomTo,
                  });
                } else if (type === 'pdf') {
                  await handlePdf({
                    period: exportPeriod,
                    baristaId: exportBaristaId,
                    paymentMethod: exportPaymentMethod,
                    includeDetails: exportIncludeDetails,
                    customFrom: exportCustomFrom,
                    customTo: exportCustomTo,
                  });
                }
              }}
            >
              {exportModalType === 'excel' ? 'Unduh Excel' : 'Unduh PDF'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function PreviewStat({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="card-surface p-3.5">
      <p className="text-[10px] font-bold uppercase tracking-wide text-muted">{label}</p>
      <p className={`tnum mt-1.5 text-base font-extrabold leading-tight sm:text-lg ${accent ? 'text-brand' : 'text-ink'}`}>
        {value}
      </p>
    </div>
  );
}
