import type {
  DocumentUnderstanding,
  ExtractedRequirement,
  ExtractionBundle,
  ValidationReport,
} from './document-unit';
import { emptyBundle } from './map-to-workspace.util';

export function assembleBundle(
  fileName: string,
  unitCount: number,
  understanding: DocumentUnderstanding,
  rows: ExtractedRequirement[],
  report: ValidationReport,
): ExtractionBundle {
  const bundle = emptyBundle(fileName);
  bundle.document = { fileName, unitCount, kind: 'structured' };
  bundle.procurement_summary = understanding;
  bundle.identified_domains = understanding.identified_domains;
  bundle.solution_areas = understanding.solution_areas;
  const byBucket: Record<string, ExtractedRequirement[]> = {};
  for (const row of rows) {
    byBucket[row.bucket] = byBucket[row.bucket] ?? [];
    byBucket[row.bucket].push(row);
  }
  bundle.technical_requirements = [
    ...(byBucket.technical ?? []),
    ...(byBucket.functional ?? []),
    ...(byBucket.security ?? []),
    ...(byBucket.architecture ?? []),
    ...(byBucket.integration ?? []),
    ...(byBucket.non_functional ?? []),
    ...(byBucket.infrastructure ?? []),
    ...(byBucket.data ?? []),
    ...(byBucket.compliance ?? []),
  ];
  bundle.business_requirements = byBucket.business ?? [];
  bundle.implementation_requirements = byBucket.implementation ?? [];
  bundle.operational_requirements = byBucket.operations ?? [];
  bundle.commercial_requirements = byBucket.commercial ?? [];
  bundle.eligibility_requirements = byBucket.eligibility ?? [];
  bundle.evaluation_criteria = byBucket.evaluation ?? [];
  bundle.administrative_requirements = [
    ...(byBucket.administrative ?? []),
    ...(byBucket.legal ?? []),
  ];
  bundle.validation_report = report;
  bundle.extraction_summary = {
    valid_workspace_rows: report.valid_requirements,
    flagged:
      report.fragments.length +
      report.duplicates.length +
      report.needs_review.length,
  };
  return bundle;
}