import {
  isInternalTrackerRow,
  isJunkRequirementLabel,
  isMetaWorksheet,
  isPlausibleRequirementText,
} from './spreadsheet-sheet-guards';

describe('spreadsheet sheet guards', () => {
  it('skips summary and internal tracker sheets by name', () => {
    expect(isMetaWorksheet('Summary')).toBe(true);
    expect(isMetaWorksheet('Technical Requirements')).toBe(false);
  });

  it('drops junk labels and internal status rollups', () => {
    expect(isJunkRequirementLabel('Total lines')).toBe(true);
    expect(
      isInternalTrackerRow(
        '1. AD MANAGEMENT (37 LINES): ALL SET TO Y ON 30-OCT-2026 (CONFIRMED BY JAY)',
      ),
    ).toBe(true);
    expect(
      isPlausibleRequirementText(
        'The bidder shall provide MFA for privileged accounts.',
        'D16.1.1',
        true,
      ),
    ).toBe(true);
    expect(isPlausibleRequirementText('Total lines', '', true)).toBe(false);
  });
});