export const DAY_MS = 24 * 60 * 60 * 1000;
const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000;

export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(' ');
}

export function rupiah(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);
}

export function rupiahCompact(value: number): string {
  const formatted = new Intl.NumberFormat('id-ID', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
  return `Rp ${formatted}`;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('id-ID').format(value);
}

export function jakartaDateKey(input: string | number | Date = new Date()): string {
  const date = input instanceof Date ? input : new Date(input);
  return new Date(date.getTime() + JAKARTA_OFFSET_MS).toISOString().slice(0, 10);
}

export function jakartaTodayKey(): string {
  return jakartaDateKey(new Date());
}

export function dayStartUtc(dateKey: string): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day) - JAKARTA_OFFSET_MS).toISOString();
}

export function addDays(dateKey: string, days: number): string {
  return new Date(Date.parse(dayStartUtc(dateKey)) + days * DAY_MS + JAKARTA_OFFSET_MS)
    .toISOString()
    .slice(0, 10);
}

export type PeriodPreset = 'today' | '7d' | '30d' | 'month' | 'year';

export const PERIOD_LABELS: Record<PeriodPreset, string> = {
  today: 'Hari Ini',
  '7d': '7 Hari',
  '30d': '30 Hari',
  month: 'Bulan Ini',
  year: 'Tahun Ini',
};

export interface DateRange {
  from: string;
  to: string;
  label: string;
}

export function rangeForPreset(preset: PeriodPreset, now = new Date()): DateRange {
  const todayKey = jakartaDateKey(now);
  const [year, month] = todayKey.split('-');
  let startKey = todayKey;

  if (preset === '7d') startKey = addDays(todayKey, -6);
  if (preset === '30d') startKey = addDays(todayKey, -29);
  if (preset === 'month') startKey = `${year}-${month}-01`;
  if (preset === 'year') startKey = `${year}-01-01`;

  return {
    from: dayStartUtc(startKey),
    to: dayStartUtc(addDays(todayKey, 1)),
    label: PERIOD_LABELS[preset],
  };
}

export function rangeForKeys(startKey: string, endKey: string): DateRange {
  const safeEnd = endKey < startKey ? startKey : endKey;
  return {
    from: dayStartUtc(startKey),
    to: dayStartUtc(addDays(safeEnd, 1)),
    label: `${formatDateKey(startKey)} – ${formatDateKey(safeEnd)}`,
  };
}

export function formatDateKey(dateKey: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${dateKey}T00:00:00Z`));
}

export function shortDateKey(dateKey: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(`${dateKey}T00:00:00Z`));
}

export function timeWib(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(iso));
}

export function dateTimeWib(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(iso));
}

export function longDateWib(iso: string | number | Date): string {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(iso));
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function waLink(number: string, message: string): string {
  const digits = number.replace(/\D/g, '').replace(/^0/, '62');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function itemSummary(items: Array<{ quantity: number; menuName: string }>): string {
  return items.map((item) => `${item.quantity}× ${item.menuName}`).join(', ');
}

export function percent(value: number): string {
  return `${value.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`;
}

export function formatInvoiceCode(invoiceNumber: string, baristaName?: string | null): string {
  if (!baristaName) return invoiceNumber;
  const words = baristaName
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const initials = words.map((w) => w[0]?.toUpperCase() ?? '').join('');
  const prefix = initials ? `B${initials}` : 'AIK';
  return invoiceNumber.replace(/^AIK-/, `${prefix}-`);
}
