/**
 * All timestamps are stored as ISO-8601 UTC strings. Business days are
 * evaluated in Asia/Jakarta (UTC+7, no DST), which keeps SQL simple and
 * portable across engines.
 */
export const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000;
export const DAY_MS = 24 * 60 * 60 * 1000;

export function toJakarta(iso) {
  return new Date(new Date(iso).getTime() + JAKARTA_OFFSET_MS);
}

export function jakartaDateKey(iso) {
  return toJakarta(iso).toISOString().slice(0, 10);
}

export function jakartaDayStartUtc(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day) - JAKARTA_OFFSET_MS).toISOString();
}

/** Inclusive start, exclusive end for a single Jakarta business day. */
export function jakartaDayRange(dateKey = jakartaDateKey(new Date().toISOString())) {
  const start = jakartaDayStartUtc(dateKey);
  return { start, end: new Date(new Date(start).getTime() + DAY_MS).toISOString(), dateKey };
}

export function isJakartaToday(iso) {
  return jakartaDateKey(iso) === jakartaDateKey(new Date().toISOString());
}

export function invoicePrefix(now = new Date()) {
  return `AIK-${jakartaDateKey(now.toISOString()).slice(2).replaceAll('-', '')}`;
}

export function jakartaLabel(iso) {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(iso));
}
