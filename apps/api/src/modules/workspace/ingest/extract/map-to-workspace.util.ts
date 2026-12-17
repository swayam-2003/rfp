import type { ExtractedRequirement, ExtractionBundle } from './document-unit';

const WORKSPACE_BUCKETS = new Set([
  'technical',
  'functional',
  'non_functional',
  'architecture',
  'security',
  'integration',
  'data',
  'implementation',
  'operations',
  'infrastructure',
  'compliance',
]);

export function isWorkspaceAnswerRow(row: ExtractedRequirement): boolean {
  if (row.validation_status === 'fragment' || row.validation_status === 'duplicate') {
    return false;
  }
  return WORKSPACE_BUCKETS.has(row.bucket);
}

export function toWorkspaceRequirements(rows: ExtractedRequirement[]) {
  return rows.filter(isWorkspaceAnswerRow).map((row, index) => ({
    ref: row.original_reference ?? '',
    section: [row.source.section, row.technical_category, row.bucket]
      .filter(Boolean)
      .join(' · '),
    text: row.requirement_text,
    mandatory: row.mandatory === true,
    answer: '',
    compliance: '',
    row: index + 1,
    sheet: row.source.sheet || row.source.page?.toString() || 'extract',
    type: row.requirement_type || row.bucket,
  }));
}

export function emptyUnderstanding() {
  return {
    procurement_objective: '',
    business_context: '',
    scope_of_work: '',
    products_platforms_services: [] as string[],
    identified_domains: [] as string[],
    solution_areas: [] as string[],
    major_modules: [] as string[],
    deployment_expectations: '',
    technical_scope: '',
  };
}

export function emptyBundle(fileName: string): ExtractionBundle {
  return {
    document: { fileName, unitCount: 0, kind: 'text' },
    procurement_summary: emptyUnderstanding(),
    identified_domains: [],
    solution_areas: [],
    technical_requirements: [],
    business_requirements: [],
    implementation_requirements: [],
    operational_requirements: [],
    commercial_requirements: [],
    eligibility_requirements: [],
    evaluation_criteria: [],
    administrative_requirements: [],
    extraction_summary: { valid_workspace_rows: 0, flagged: 0 },
    validation_report: {
      total_extracted: 0,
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
    },
  };
}