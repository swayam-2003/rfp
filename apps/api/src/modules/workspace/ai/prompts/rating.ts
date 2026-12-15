/**
 * Compliance / confidence / status rating helpers.
 * Ported from XpediOo Studio 00/03 README rules.
 */

// ---------------------------------------------------------------------------
// Compliance list (the only valid compliance values)
// ---------------------------------------------------------------------------
export const COMPL = [
  { k: 'Fully Compliant', c: 'c-full', s: 'Full' },
  { k: 'Partially Compliant', c: 'c-partial', s: 'Partial' },
  { k: 'Customisation', c: 'c-custom', s: 'Custom' },
  { k: 'Third-party', c: 'c-third', s: '3rd party' },
  { k: 'Roadmap', c: 'c-road', s: 'Roadmap' },
  { k: 'Not Compliant', c: 'c-not', s: 'Not compliant' },
  { k: 'Needs input', c: 'c-need', s: 'Needs input' },
] as const;

export type ComplianceKey = (typeof COMPL)[number]['k'];
export type ConfidenceLevel = 'High' | 'Medium' | 'Low';
export type AnswerStatus = 'draft' | 'needs' | 'approved';

export const VALID_COMPLIANCE_KEYS = COMPL.map((c) => c.k);
export const VALID_CONFIDENCE_LEVELS: ConfidenceLevel[] = [
  'High',
  'Medium',
  'Low',
];

/** Returns true when compliance indicates a gap / non-standard response. */
export function isDeviation(k: string): boolean {
  return [
    'Partially Compliant',
    'Customisation',
    'Third-party',
    'Roadmap',
    'Not Compliant',
  ].includes(k);
}

/**
 * Rating rule from draftReqs (06):
 * status is "draft" only when confidence is High AND compliance is not "Needs input";
 * everything else goes to "needs" (Needs attention).
 */
export function deriveAnswerStatus(
  confidence: string,
  compliance: string,
): AnswerStatus {
  if (confidence === 'High' && compliance !== 'Needs input') {
    return 'draft';
  }
  return 'needs';
}

/** Normalise an AI-returned compliance value to a valid key, defaulting to "Needs input". */
export function normaliseCompliance(raw: string): ComplianceKey {
  return (COMPL.find((c) => c.k === raw)?.k ?? 'Needs input') as ComplianceKey;
}

/** Normalise an AI-returned confidence value. */
export function normaliseConfidence(raw: string): ConfidenceLevel {
  return VALID_CONFIDENCE_LEVELS.includes(raw as ConfidenceLevel)
    ? (raw as ConfidenceLevel)
    : 'Low';
}

/** Short compliance label for display. */
export function complShort(c: string): string {
  return (
    ({
      'Fully Compliant': 'Full',
      'Partially Compliant': 'Partial',
      'Not Compliant': 'Not compliant',
    } as Record<string, string>)[c] ??
    c ??
    'blank'
  );
}

// ---------------------------------------------------------------------------
// Stats helpers (from stats() function)
// ---------------------------------------------------------------------------
export interface Requirement {
  status?: string;
  answer?: string;
  confidence?: string;
  compliance?: string;
  mandatory?: boolean;
}

export interface RfpStats {
  total: number;
  approved: number;
  drafted: number;
  needs: number;
  dev: number;
  pct: number;
}

export function computeStats(reqs: Requirement[]): RfpStats {
  const total = reqs.length;
  const approved = reqs.filter((r) => r.status === 'approved').length;
  const drafted = reqs.filter(
    (r) => r.answer && r.answer.trim(),
  ).length;
  const needs = reqs.filter(
    (r) =>
      r.status !== 'approved' &&
      (r.confidence === 'Low' ||
        r.compliance === 'Needs input' ||
        !r.answer),
  ).length;
  const dev = reqs.filter((r) => isDeviation(r.compliance ?? '')).length;
  const pct = total ? Math.round((approved / total) * 100) : 0;
  return { total, approved, drafted, needs, dev, pct };
}

/** SME confirmation verdict mapping: [key, label, compliance]. */
export const SME_VERDICTS = [
  ['yes', 'Yes', 'Fully Compliant'],
  ['partly', 'Partly', 'Partially Compliant'],
  ['no', 'No', 'Not Compliant'],
] as const;

export function smeLead(verdict: string): string {
  if (verdict === 'yes') return 'Yes.';
  if (verdict === 'partly') return 'Partially.';
  return 'No.';
}
