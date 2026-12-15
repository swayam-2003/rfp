/** Sheets that are never compliance matrices (internal trackers, covers, etc.). */
export function isMetaWorksheet(name: string): boolean {
  const n = name.trim();
  if (
    /^(summary|cover|index|toc|contents|revision|changelog|version|notes|dashboard|overview)$/i.test(
      n,
    )
  ) {
    return true;
  }
  if (/^sheet\s*\d+\s*$/i.test(n)) return true;
  return /do not touch|legend|dropdown|readme|instruction|internal|tracker|status/i.test(n);
}

export function isJunkRequirementLabel(text: string): boolean {
  const t = text.trim().toLowerCase();
  if (t.length < 4) return true;
  if (/^(total lines?|part\s*\d+|section\s*\d+|sheet\s*\d+|annexure\s*\d*\s*)$/.test(t)) {
    return true;
  }
  if (/^\d+\s*part:?\s*total\s+lines?$/.test(t)) return true;
  return false;
}

/** Buyer-side status rollups pasted into Excel (not answerable requirements). */
export function isInternalTrackerRow(text: string): boolean {
  const t = text.trim();
  if (t.length < 40) return false;
  const tracker =
    /\(\s*\d+\s*lines?\s*\)/i.test(t) &&
    (/\ball\s+set\s+to\s+y\b/i.test(t) ||
      /\bconfirmed\s+by\b/i.test(t) ||
      /\bon\s+\d{1,2}[-/][a-z]{3}/i.test(t));
  if (tracker) return true;
  if (/^\d+\.\s+[A-Z][A-Z0-9\s/&-]{8,}\(\s*\d+\s*lines?\s*\)/i.test(t)) return true;
  return false;
}

export function looksLikeClauseRef(ref: string): boolean {
  const r = ref.trim();
  if (!r) return false;
  return (
    /^[A-Z]\d+(?:\.\d+)*$/i.test(r) ||
    /^Q?\d+(?:\.\d+)*(?:\/\d+(?:\.\d+)*)?\.?$/i.test(r) ||
    /^\d+(?:\.\d+)+$/.test(r) ||
    /^\d+$/.test(r)
  );
}

export function isPlausibleRequirementText(
  text: string,
  ref: string,
  hasMatrixColumns: boolean,
): boolean {
  if (isJunkRequirementLabel(text) || isInternalTrackerRow(text)) return false;
  const len = text.trim().length;
  if (len < 12) return false;
  if (len < 28 && !looksLikeClauseRef(ref) && !extractBriefRef(text)) {
    return false;
  }
  if (!hasMatrixColumns && len < 40 && !looksLikeClauseRef(ref)) return false;
  return true;
}

function extractBriefRef(text: string): string {
  const m = text.match(/^([A-Z]\d+(?:\.\d+)*)\b/i);
  return m?.[1] ?? '';
}