import type { ExtractedRequirement } from './document-unit';
import {
  isFragmentText,
  normalizeReqKey,
  validateRequirements,
} from './validate-extraction.util';

function row(text: string, id: string, ref: string | null = null): ExtractedRequirement {
  return {
    id,
    original_reference: ref,
    title: text.slice(0, 40),
    requirement_text: text,
    requirement_type: 'functional',
    technical_category: '',
    domain: ['itsm'],
    solution_area: [],
    priority: 'unknown',
    mandatory: null,
    explicit_or_inferred: 'explicit',
    sub_requirements: [],
    source: {
      file: 't.pdf',
      page: 2,
      sheet: null,
      section: 'Scope',
      subsection: '',
      table: '',
      row_or_location: '2',
      source_excerpt: text.slice(0, 80),
    },
    confidence: 0.8,
    validation_status: 'pending',
    bucket: 'technical',
  };
}

describe('validate-extraction.util', () => {
  it('flags short non-obligation text as fragment', () => {
    expect(isFragmentText('ITSM platform')).toBe(true);
    expect(
      isFragmentText(
        'The bidder shall provide a cloud-hosted ITSM module with CMDB integration.',
      ),
    ).toBe(false);
  });

  it('dedupes by normalized text and reference', () => {
    const a = row('Vendor shall provide SSO.', 'REQ-0001', '1.1');
    const b = row('Vendor shall provide SSO.', 'REQ-0002', '1.1');
    const { rows, report } = validateRequirements([a, b]);
    expect(report.duplicates).toHaveLength(1);
    expect(rows.find((r) => r.id === 'REQ-0002')?.validation_status).toBe(
      'duplicate',
    );
  });

  it('normalizes keys for duplicate detection', () => {
    const key = normalizeReqKey('  Foo   BAR ', 'A.1');
    expect(key).toBe('a.1|foo bar');
  });
});