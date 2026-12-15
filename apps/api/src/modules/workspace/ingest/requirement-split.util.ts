export const MAX_REQ_TEXT_CHARS = 4_500;

/** Letter-prefixed refs may appear mid-line; numeric refs usually start a line. */
const CLAUSE_SPLIT_RE =
  /(?=\b[A-Z]\d+(?:\.\d+)+\s)|(?=\bQ\d+(?:\.\d+)*\/\d+(?:\.\d+)*\.?\s)|(?=(?:^|\n)\s*\d+\.\d+(?:\.\d+)*\s)/i;

export type RequirementLike = {
  ref?: string;
  section?: string;
  text: string;
  mandatory?: boolean;
  answer?: string;
  compliance?: string;
  row?: number;
  sheet?: string;
  type?: string;
};

/** True when rows look like a whole document stuffed into one or few items. */
export function looksLumpedRequirements(
  rows: Array<{ text: string }>,
): boolean {
  if (!rows.length) return false;
  if (rows.length === 1 && rows[0].text.length > 500) return true;
  if (
    rows.length <= 3 &&
    Math.max(...rows.map((r) => r.text.length)) > 2_000
  ) {
    return true;
  }
  return false;
}

/** Split ITIL / SOC style numbering: 1.1, 18.3.1.1, Q18.3/1.1 */
export function splitNumberedRequirementText(text: string): string[] {
  const trimmed = text.trim();
  if (trimmed.length < 80) return [trimmed];

  const byClause = trimmed
    .split(CLAUSE_SPLIT_RE)
    .map((s) => s.trim())
    .filter((s) => s.length >= 12);

  if (byClause.length > 1) return byClause;

  const byLine = trimmed
    .split(/\n+(?=\s*(?:\d+\.)+\d*[\s.)-])/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 12);

  if (byLine.length > 1) return byLine;

  return [trimmed];
}

function inferSectionFromText(text: string): string {
  const head = text.split('\n')[0]?.trim() ?? '';
  if (/^Workstream\s+[A-C]/i.test(head)) return head.slice(0, 80);
  if (/^[A-C]\.\s/.test(head)) return head.slice(0, 80);
  if (head.length < 60) return head;
  return '';
}

export function expandOversizedRequirements<T extends RequirementLike>(
  rows: T[],
): T[] {
  const out: T[] = [];
  for (const row of rows) {
    const text = row.text.trim();
    if (!text) continue;
    if (text.length <= MAX_REQ_TEXT_CHARS) {
      out.push(row);
      continue;
    }

    const numbered = splitNumberedRequirementText(text);
    if (numbered.length > 1) {
      numbered.forEach((part, idx) => {
        const slice =
          part.length > MAX_REQ_TEXT_CHARS
            ? part.slice(0, MAX_REQ_TEXT_CHARS)
            : part;
        out.push({
          ...row,
          ref: row.ref || extractLeadingRef(part) || String(idx + 1),
          section: row.section || inferSectionFromText(part),
          text: slice,
        });
      });
      continue;
    }

    const parts = text.split(
      /\n(?=(?:[A-Z][A-Z0-9 &–—-]{3,}|[A-C]\.\s|Workstream\s+\d|PARTNER BRIEF|PURPOSE|Scope|Executive summary|Confidentiality))/,
    );
    const usable = parts.map((p) => p.trim()).filter((p) => p.length >= 20);
    if (usable.length <= 1) {
      const paras = text
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter((p) => p.length >= 40);
      if (paras.length > 1) {
        paras.forEach((para, idx) => {
          out.push({
            ...row,
            ref: row.ref || String(idx + 1),
            section: row.section || inferSectionFromText(para),
            text: para.slice(0, MAX_REQ_TEXT_CHARS),
          });
        });
        continue;
      }
      out.push({
        ...row,
        text: text.slice(0, MAX_REQ_TEXT_CHARS),
      });
      continue;
    }
    usable.forEach((para, idx) => {
      if (para.length < 15) return;
      out.push({
        ...row,
        ref: row.ref || String(idx + 1),
        section: row.section || inferSectionFromText(para),
        text:
          para.length > MAX_REQ_TEXT_CHARS
            ? para.slice(0, MAX_REQ_TEXT_CHARS)
            : para,
      });
    });
  }
  return out.length ? out : rows;
}

export function extractLeadingRef(text: string): string {
  const patterns = [
    /^([A-Z]\d+(?:\.\d+)*)\s*/,
    /^(Q?\d+(?:\.\d+)*(?:\/\d+(?:\.\d+)*)?\.?)\s*/i,
    /^(\d+(?:\.\d+)+)\s*/,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m?.[1]) return m[1].replace(/\.$/, '');
  }
  return '';
}

function normalizeDedupeText(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ').trim();
}

export function dedupeRequirements<T extends RequirementLike>(rows: T[]): T[] {
  const seen = new Set<string>();
  return rows.filter((row) => {
    const key = normalizeDedupeText(row.text).slice(0, 160);
    if (key.length < 8 || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Drop duplicates within one workbook; never collapse the same clause across files. */
export function dedupeRequirementsBySource<T extends RequirementLike>(
  rows: T[],
  sourceOf: (row: T) => string,
): T[] {
  const seen = new Set<string>();
  return rows.filter((row) => {
    const text = normalizeDedupeText(row.text);
    if (text.length < 8) return false;
    const scope = sourceOf(row).trim();
    const ref = (row.ref ?? '').trim().toLowerCase();
    const rowIndex = row.row != null ? String(row.row) : '';
    const key = `${scope}\0${ref}\0${rowIndex}\0${text.slice(0, 200)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function sourceScopeForMergedRow(row: RequirementLike): string {
  const sheet = (row.sheet ?? '').trim();
  if (sheet.includes('::')) return sheet;
  const section = (row.section ?? '').trim();
  return sheet || section || 'unknown';
}

/** One clause for AI draft when the stored row still contains a long blob. */
export function focusTextForDraft(text: string, max = 1_400): string {
  const parts = splitNumberedRequirementText(text);
  const pick = parts[0] ?? text.trim();
  if (pick.length <= max) return pick;
  return pick.slice(0, max);
}