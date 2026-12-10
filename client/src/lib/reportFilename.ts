export type ExportPeriodType = 'today' | '7d' | 'month' | 'year' | 'custom';

const periodLabels: Record<ExportPeriodType, string> = {
  today: 'Harian',
  '7d': 'Mingguan',
  month: 'Bulanan',
  year: 'Tahunan',
  custom: 'Custom',
};

function sanitizeSegment(text: string): string {
  return text
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-zA-Z0-9-_]/g, '')
    .replace(/-+/g, '-');
}

export function buildReportFilename(opts: {
  period: ExportPeriodType;
  fromDate: string; // YYYY-MM-DD
  toDate: string;   // YYYY-MM-DD
  baristaName?: string;
  paymentMethod?: string;
  ext: 'pdf' | 'xlsx';
}): string {
  const periode = periodLabels[opts.period];

  let rentang = opts.fromDate;
  if (opts.period === 'month') {
    rentang = opts.fromDate.slice(0, 7);
  } else if (opts.period === 'year') {
    rentang = opts.fromDate.slice(0, 4);
  } else if (opts.period === '7d' || opts.period === 'custom') {
    rentang = `${opts.fromDate}_sd_${opts.toDate}`;
  }

  const barista = opts.baristaName ? sanitizeSegment(opts.baristaName) : 'All-Barista';
  const metode =
    opts.paymentMethod === 'cash'
      ? '_Cash'
      : opts.paymentMethod === 'qris'
        ? '_QRIS'
        : '';

  return `Laporan-AllInKopi_${periode}_${rentang}_${barista}${metode}.${opts.ext}`;
}
