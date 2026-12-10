import { calculateRfpProgress } from './rfp-progress.calculator';

describe('calculateRfpProgress', () => {
  it('counts approved and needs', () => {
    const stats = calculateRfpProgress([
      { status: 'approved', answer: 'yes', compliance: 'Comply' },
      { status: 'draft', answer: '', compliance: 'Needs input' },
    ]);
    expect(stats.total).toBe(2);
    expect(stats.approved).toBe(1);
    expect(stats.needs).toBe(1);
  });
});