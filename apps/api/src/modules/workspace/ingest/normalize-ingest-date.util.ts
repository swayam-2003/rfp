const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Normalize tender dates to YYYY-MM-DD (India-style DMY in source files). */
export function normalizeIngestDate(raw: string): string {
  const t = raw.trim().replace(/\s+/g, ' ');
  if (!t) return '';
  if (ISO.test(t)) return t;

  const dmy = t.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (dmy) {
    const day = dmy[1].padStart(2, '0');
    const month = dmy[2].padStart(2, '0');
    const year = dmy[3];
    return `${year}-${month}-${day}`;
  }

  const ymd = t.match(/^(\d{4})[./-](\d{1,2})[./-](\d{1,2})$/);
  if (ymd) {
    return `${ymd[1]}-${ymd[2].padStart(2, '0')}-${ymd[3].padStart(2, '0')}`;
  }

  const monthName = t.match(
    /^(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})$/,
  );
  if (monthName) {
    const parsed = Date.parse(`${monthName[2]} ${monthName[1]}, ${monthName[3]}`);
    if (!Number.isNaN(parsed)) {
      return new Date(parsed).toISOString().slice(0, 10);
    }
  }

  const ms = Date.parse(t);
  if (!Number.isNaN(ms)) {
    return new Date(ms).toISOString().slice(0, 10);
  }

  return '';
}

export const INGEST_CARD_DATE_KEYS = [
  'issueDate',
  'preBidDate',
  'dueDate',
] as const;