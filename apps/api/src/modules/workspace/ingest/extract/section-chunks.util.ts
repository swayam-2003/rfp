import type { DocumentUnit } from './document-unit';

const TARGET = 5_500;
const OVERLAP_UNITS = 1;

export type SectionChunk = {
  text: string;
  file: string;
  pageStart: number | null;
  pageEnd: number | null;
  sheets: string[];
  section: string;
};

/** Page/sheet-aware packing with one-unit overlap when a section may split. */
export function buildSectionChunks(units: DocumentUnit[]): SectionChunk[] {
  const chunks: SectionChunk[] = [];
  let batch: DocumentUnit[] = [];
  let size = 0;
  const flush = (keepLast: boolean) => {
    if (!batch.length) return;
    chunks.push(toChunk(batch));
    if (keepLast && batch.length) {
      batch = batch.slice(-OVERLAP_UNITS);
      size = batch.reduce((n, u) => n + u.text.length, 0);
    } else {
      batch = [];
      size = 0;
    }
  };
  for (const unit of units) {
    if (!unit.text.trim()) continue;
    if (size + unit.text.length > TARGET && batch.length) flush(true);
    batch.push(unit);
    size += unit.text.length;
  }
  flush(false);
  return chunks;
}

function toChunk(batch: DocumentUnit[]): SectionChunk {
  const pages = batch.map((u) => u.page).filter((p): p is number => p != null);
  const sheets = [
    ...new Set(batch.map((u) => u.sheet).filter((s): s is string => Boolean(s))),
  ];
  return {
    file: batch[0]?.file ?? '',
    pageStart: pages.length ? Math.min(...pages) : null,
    pageEnd: pages.length ? Math.max(...pages) : null,
    sheets,
    section: batch.find((u) => u.section)?.section ?? '',
    text: batch
      .map((u) => {
        const loc = u.page
          ? `page ${u.page}`
          : u.sheet
            ? `sheet ${u.sheet}`
            : 'block';
        return `[${loc}${u.section ? ` | ${u.section}` : ''}]\n${u.text}`;
      })
      .join('\n\n'),
  };
}