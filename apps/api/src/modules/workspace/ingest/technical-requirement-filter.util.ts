/** Requirement types that belong in the technical / compliance matrix workspace. */
const TECHNICAL_BID_TYPES = new Set(['technical', 'functional', 'sla', 'security']);

const NON_TECHNICAL_BID_TYPES = new Set([
  'eligibility',
  'commercial',
  'legal',
  'format',
]);

export function normalizeIngestRequirementType(raw: string | undefined): string {
  const t = String(raw ?? '').trim();
  if (!t) return '';
  if (/^security$/i.test(t)) return 'Technical';
  const lower = t.toLowerCase();
  if (TECHNICAL_BID_TYPES.has(lower)) {
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  }
  if (NON_TECHNICAL_BID_TYPES.has(lower)) {
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  }
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function isTechnicalBidRequirementType(type: string | undefined): boolean {
  const normalized = normalizeIngestRequirementType(type).toLowerCase();
  if (!normalized) return true;
  if (NON_TECHNICAL_BID_TYPES.has(normalized)) return false;
  return TECHNICAL_BID_TYPES.has(normalized);
}

/** Workbook tabs that are never technical compliance matrices. */
export function isNonTechnicalBidWorksheet(name: string): boolean {
  const n = name.trim();
  if (!n) return false;
  return (
    /commercial|pricing|\bprice\b|financial|boq|bill of quant|costing|license\s*cost/i.test(
      n,
    ) ||
    /eligib|pre-?qual|\bpq\b|vendor qualif|turnover|experience criteria/i.test(
      n,
    ) ||
    /legal|\bgtc\b|general terms|terms and cond|indemnity|warranty bid/i.test(
      n,
    ) ||
    /bid format|submission format|cover letter|envelope|index only/i.test(n)
  );
}

export function filterToTechnicalBidRequirements<
  T extends { type?: string; text?: string },
>(rows: T[]): T[] {
  return rows.filter((row) => isTechnicalBidRequirementType(row.type));
}