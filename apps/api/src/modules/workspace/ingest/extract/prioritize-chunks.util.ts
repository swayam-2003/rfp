import type { SectionChunk } from './section-chunks.util';

const OBLIGATION = /\b(shall|must|should provide|specification|scope of work|annexure|technical)\b/i;
const SKIP = /table of contents|instructions to bidders|^nit\b|earnest money deposit only/i;
export function selectChunksForExtraction(
  chunks: SectionChunk[],
  maxChunks = 24,
): {
  selected: SectionChunk[];
  skipped: number;
} {
  const limit = maxChunks <= 0 ? chunks.length : maxChunks;
  if (chunks.length <= limit) {
    return { selected: chunks, skipped: 0 };
  }
  const scored = chunks.map((chunk, order) => ({
    chunk,
    order,
    score: scoreChunk(chunk.text),
  }));
  scored.sort((a, b) => b.score - a.score || a.order - b.order);
  const top = scored.slice(0, limit).sort((a, b) => a.order - b.order);
  return {
    selected: top.map((row) => row.chunk),
    skipped: chunks.length - limit,
  };
}

function scoreChunk(text: string): number {
  const sample = text.slice(0, 4000);
  if (SKIP.test(sample) && !OBLIGATION.test(sample)) return -2;
  let score = 0;
  if (OBLIGATION.test(sample)) score += 4;
  if (/\d+\.\d+/.test(sample)) score += 2;
  if (/\b(annexure|specification|matrix|requirement)\b/i.test(sample)) score += 2;
  return score;
}