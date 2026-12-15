import { RfpIngestService } from './rfp-ingest.service';
import {
  dedupeRequirements,
  dedupeRequirementsBySource,
  sourceScopeForMergedRow,
} from './requirement-split.util';

describe('multi-file ingest merge', () => {
  const ingest = new RfpIngestService({} as never, {} as never);

  const req = (text: string, file = 'annex-a') => ({
    ref: 'D16.1',
    section: 'Security',
    text,
    sheet: `${file}::Requirements`,
  });

  it('does not collapse identical clauses from different uploaded files', () => {
    const shared =
      'The bidder shall provide multi-factor authentication for all privileged accounts.';
    const a = req(shared, 'StockHolding_Compliance');
    const b = req(shared, 'StockHolding_Submission');
    const bySource = dedupeRequirementsBySource(
      [a, b],
      sourceScopeForMergedRow,
    );
    const global = dedupeRequirements([a, b]);
    expect(bySource).toHaveLength(2);
    expect(global).toHaveLength(1);
  });

  it('merged count is at least the largest single-file parse', () => {
    const mk = (fileName: string, count: number) => ({
      kind: 'excel' as const,
      fileName,
      card: {},
      libraryPairs: [],
      requirements: Array.from({ length: count }, (_, i) => ({
        ref: `R${i}`,
        section: 'Tech',
        text: `${fileName} requirement ${i} with enough text to parse`,
        sheet: 'Sheet1',
      })),
      previewRows: [],
    });

    const one = mk('file-one.xlsx', 348);
    const two = mk('file-two.xlsx', 348);
    const three = mk('file-three.xlsx', 12);

    const single = ingest.mergeParseResults([one]);
    const merged = ingest.mergeParseResults([one, two, three]);

    expect(single.requirements).toHaveLength(348);
    expect(merged.requirements.length).toBeGreaterThanOrEqual(348);
    expect(merged.requirements).toHaveLength(348 + 348 + 12);
  });
});