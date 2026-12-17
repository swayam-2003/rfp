import type {
  ExtractedRequirement,
  ValidationReport,
} from './document-unit';

const OBLIGATION =
  /\b(shall|must|should|will provide|is required to|required to)\b/i;

export function isFragmentText(text: string): boolean {
  const t = text.trim();
  if (t.length < 40) return true;
  if (/^(chapter|section|annexure|appendix|table of contents)\b/i.test(t) && t.length < 80) {
    return true;
  }
  if (!OBLIGATION.test(t) && t.split(/\s+/).length < 12) return true;
  return false;
}

export function normalizeReqKey(text: string, ref: string | null): string {
  const body = text.toLowerCase().replace(/\s+/g, ' ').trim();
  return `${(ref ?? '').toLowerCase()}|${body}`;
}

export function validateRequirements(
  rows: ExtractedRequirement[],
): { rows: ExtractedRequirement[]; report: ValidationReport } {
  const report: ValidationReport = {
    total_extracted: rows.length,
    valid_requirements: 0,
    non_technical_records: 0,
    duplicates: [],
    fragments: [],
    incomplete: [],
    needs_review: [],
    by_domain: {},
    by_category: {},
    source_coverage: { with_source: 0, without_source: 0 },
    failed_chunks: [],
  };
  const seen = new Map<string, string>();
  const out: ExtractedRequirement[] = [];
  rows.forEach((row, i) => applyRow(row, i, seen, out, report));
  report.valid_requirements = out.filter((r) => r.validation_status === 'valid').length;
  report.non_technical_records = out.filter((r) =>
    /eligibility|commercial|legal|administrative|evaluation/.test(r.bucket),
  ).length;
  return { rows: out, report };
}

function applyRow(
  row: ExtractedRequirement,
  index: number,
  seen: Map<string, string>,
  out: ExtractedRequirement[],
  report: ValidationReport,
): void {
  const text = row.requirement_text.trim();
  const id = row.id || `REQ-${String(index + 1).padStart(4, '0')}`;
  let status = row.validation_status;
  if (!text) {
    status = 'fragment';
    report.incomplete.push(id);
  } else if (isFragmentText(text)) {
    status = 'fragment';
    report.fragments.push(id);
  }
  const key = normalizeReqKey(text, row.original_reference);
  const prior = seen.get(key);
  if (prior && text) {
    status = 'duplicate';
    report.duplicates.push({
      id,
      of: prior,
      reason: 'Same normalized text and original_reference',
    });
  } else if (text) {
    seen.set(key, id);
  }
  const hasSource = Boolean(
    row.source.source_excerpt || row.source.page || row.source.sheet || row.source.section,
  );
  if (hasSource) report.source_coverage.with_source += 1;
  else {
    report.source_coverage.without_source += 1;
    if (status === 'valid' || status === 'pending') {
      status = 'review';
      report.needs_review.push(id);
    }
  }
  if (status === 'pending') status = 'valid';
  for (const d of row.domain) {
    report.by_domain[d] = (report.by_domain[d] ?? 0) + 1;
  }
  const cat = row.requirement_type || row.bucket;
  report.by_category[cat] = (report.by_category[cat] ?? 0) + 1;
  out.push({ ...row, id, validation_status: status, requirement_text: text });
}