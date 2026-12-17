import { tok } from './prompts/prompt-shared-plumbing';

export type KnowledgeCitation = {
  id: string;
  kind: 'library' | 'fact' | 'source';
  label: string;
  snippet: string;
  score: number;
};

type LibraryRow = {
  id: string;
  q: string;
  a: string;
  section?: string;
};

export function scoreLibraryRow(
  row: LibraryRow,
  tokens: Set<string>,
): number {
  const hay = `${row.q} ${row.a}`.toLowerCase();
  let score = 0;
  for (const t of tokens) {
    if (hay.includes(t)) score += 1;
  }
  return score;
}

export function scoreFactRow(
  name: string,
  value: string,
  tokens: Set<string>,
): number {
  const hay = `${name} ${value}`.toLowerCase();
  let score = 0;
  for (const t of tokens) {
    if (hay.includes(t)) score += 1;
  }
  return score;
}

export function tokeniseRequirementQuery(...parts: string[]): Set<string> {
  const joined = parts.filter(Boolean).join(' ');
  return new Set(tok(joined));
}

export function normaliseAnswerKey(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ').trim();
}

function libraryCitationLabel(row: LibraryRow): string {
  const section = row.section?.trim() ?? '';
  if (section && section !== '1' && !/^\d+$/.test(section)) {
    return section;
  }
  const q = row.q.trim();
  if (q) return q.length > 72 ? `${q.slice(0, 69)}…` : q;
  return 'Answer library';
}

function preferLibraryRow(candidate: LibraryRow, current: LibraryRow): boolean {
  const candSection = candidate.section?.trim() ?? '';
  const curSection = current.section?.trim() ?? '';
  const candNamed = candSection && candSection !== '1' && !/^\d+$/.test(candSection);
  const curNamed = curSection && curSection !== '1' && !/^\d+$/.test(curSection);
  if (candNamed && !curNamed) return true;
  if (!candNamed && curNamed) return false;
  return candidate.q.trim().length > current.q.trim().length;
}

/** One row per identical answer text — keeps the best label for citations and KB. */
export function collapseLibraryRowsByAnswer(rows: LibraryRow[]): LibraryRow[] {
  const map = new Map<string, LibraryRow>();
  for (const row of rows) {
    const key = normaliseAnswerKey(row.a);
    if (!key) continue;
    const existing = map.get(key);
    if (!existing || preferLibraryRow(row, existing)) {
      map.set(key, row);
    }
  }
  return [...map.values()];
}

function dedupeCitations(
  rows: KnowledgeCitation[],
  max: number,
): KnowledgeCitation[] {
  const seenText = new Set<string>();
  const seenIds = new Set<string>();
  const out: KnowledgeCitation[] = [];
  for (const row of rows) {
    if (seenIds.has(row.id)) continue;
    const textKey = normaliseAnswerKey(row.snippet);
    if (seenText.has(textKey)) continue;
    seenIds.add(row.id);
    seenText.add(textKey);
    out.push(row);
    if (out.length >= max) break;
  }
  return out;
}

export function pickKnowledgeCitations(
  library: LibraryRow[],
  facts: Array<{ id: string; name: string; value: string }>,
  tokens: Set<string>,
  max = 6,
): KnowledgeCitation[] {
  const uniqueLibrary = collapseLibraryRowsByAnswer(library);
  const libHits = uniqueLibrary
    .map((row) => ({
      id: row.id,
      kind: 'library' as const,
      label: libraryCitationLabel(row),
      snippet: row.a.slice(0, 280),
      score: scoreLibraryRow(row, tokens),
    }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);

  const factHits = facts
    .map((f) => ({
      id: f.id,
      kind: 'fact' as const,
      label: f.name,
      snippet: f.value.slice(0, 280),
      score: scoreFactRow(f.name, f.value, tokens),
    }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);

  const ranked = [...libHits, ...factHits].sort((a, b) => b.score - a.score);
  return dedupeCitations(ranked, max);
}

export function hasAdequateKnowledgeSupport(
  citations: KnowledgeCitation[],
  minScore = 2,
): boolean {
  if (!citations.length) return false;
  return citations[0].score >= minScore;
}