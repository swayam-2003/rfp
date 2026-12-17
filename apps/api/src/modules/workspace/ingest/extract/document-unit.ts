export type DocumentUnit = {
  file: string;
  page: number | null;
  sheet: string | null;
  section: string;
  text: string;
  kind: 'page' | 'sheet' | 'block';
};

export type RequirementSource = {
  file: string;
  page: number | null;
  sheet: string | null;
  section: string;
  subsection: string;
  table: string;
  row_or_location: string;
  source_excerpt: string;
};

export type ExtractedRequirement = {
  id: string;
  original_reference: string | null;
  title: string;
  requirement_text: string;
  requirement_type: string;
  technical_category: string;
  domain: string[];
  solution_area: string[];
  priority: 'unknown' | 'high' | 'medium' | 'low';
  mandatory: boolean | null;
  explicit_or_inferred: 'explicit' | 'inferred';
  sub_requirements: string[];
  source: RequirementSource;
  confidence: number;
  validation_status: 'pending' | 'valid' | 'fragment' | 'duplicate' | 'review';
  bucket: string;
};

export type DocumentUnderstanding = {
  procurement_objective: string;
  business_context: string;
  scope_of_work: string;
  products_platforms_services: string[];
  identified_domains: string[];
  solution_areas: string[];
  major_modules: string[];
  deployment_expectations: string;
  technical_scope: string;
};

export type ValidationReport = {
  total_extracted: number;
  valid_requirements: number;
  non_technical_records: number;
  duplicates: Array<{ id: string; of: string; reason: string }>;
  fragments: string[];
  incomplete: string[];
  needs_review: string[];
  by_domain: Record<string, number>;
  by_category: Record<string, number>;
  source_coverage: { with_source: number; without_source: number };
  failed_chunks: string[];
};

export type ExtractionBundle = {
  document: { fileName: string; unitCount: number; kind: string };
  procurement_summary: DocumentUnderstanding;
  identified_domains: string[];
  solution_areas: string[];
  technical_requirements: ExtractedRequirement[];
  business_requirements: ExtractedRequirement[];
  implementation_requirements: ExtractedRequirement[];
  operational_requirements: ExtractedRequirement[];
  commercial_requirements: ExtractedRequirement[];
  eligibility_requirements: ExtractedRequirement[];
  evaluation_criteria: ExtractedRequirement[];
  administrative_requirements: ExtractedRequirement[];
  extraction_summary: {
    valid_workspace_rows: number;
    flagged: number;
  };
  validation_report: ValidationReport;
};