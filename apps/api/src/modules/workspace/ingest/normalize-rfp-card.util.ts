import {
  INGEST_CARD_DATE_KEYS,
  normalizeIngestDate,
} from './normalize-ingest-date.util';

const SEGMENT_TO_VERTICAL: Record<string, string> = {
  bfsi: 'BFSI',
  banking: 'BFSI',
  finance: 'BFSI',
  psu: 'PSU',
  government: 'Government',
  govt: 'Government',
  'public sector': 'Government',
  enterprise: 'Enterprise',
  healthcare: 'Healthcare',
  telecom: 'Telecom',
  manufacturing: 'Manufacturing',
};

export function inferVerticalFromText(
  vertical: string,
  segment: string,
  title: string,
  configuredNames: string[],
): string {
  const v = vertical.trim();
  if (v) {
    const hit = configuredNames.find(
      (n) => n.toLowerCase() === v.toLowerCase(),
    );
    return hit ?? v;
  }

  const hay = `${segment} ${title}`.toLowerCase();
  for (const name of configuredNames) {
    if (name.length > 2 && hay.includes(name.toLowerCase())) return name;
  }

  for (const [needle, mapped] of Object.entries(SEGMENT_TO_VERTICAL)) {
    if (hay.includes(needle)) return mapped;
  }

  const seg = segment.trim();
  if (seg) {
    const mapped = SEGMENT_TO_VERTICAL[seg.toLowerCase()];
    if (mapped) return mapped;
    return seg;
  }

  return '';
}

export function normalizeRfpCardRecord(
  card: Record<string, string>,
  configuredVerticals: string[] = [],
): Record<string, string> {
  const out = { ...card };
  for (const key of INGEST_CARD_DATE_KEYS) {
    const raw = out[key];
    if (raw) out[key] = normalizeIngestDate(raw) || raw;
  }

  const vertical = inferVerticalFromText(
    String(out.vertical ?? ''),
    String(out.segment ?? ''),
    String(out.title ?? ''),
    configuredVerticals,
  );
  if (vertical) {
    out.vertical = vertical;
    if (!out.segment?.trim()) out.segment = vertical;
  }

  return out;
}