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

export function pickKnowledgeCitations(
  library: LibraryRow[],
  facts: Array<{ id: string; name: string; value: string }>,
  tokens: Set<string>,
  max = 6,
): KnowledgeCitation[] {
  const libHits = library
    .map((row) => ({
      id: row.id,
      kind: 'library' as const,
      label: row.section?.trim() || row.q.slice(0, 72) || 'Answer library',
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

  return [...libHits, ...factHits]
    .sort((a, b) => b.score - a.score)
    .slice(0, max);
}

export function hasAdequateKnowledgeSupport(
  citations: KnowledgeCitation[],
  minScore = 2,
): boolean {
  if (!citations.length) return false;
  return citations[0].score >= minScore;
}