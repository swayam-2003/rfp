import {
  extractLeadingRef,
  splitNumberedRequirementText,
} from './requirement-split.util';

describe('requirement-split.util', () => {
  it('splits letter-prefixed clause ids (Goa / SOC style)', () => {
    const blob = `D16.3.1.1 The bidder shall hold ITIL 4 certification covering 14 practices.
D16.3.1.2 The SOC shall provide 24x7 monitoring.`;
    const parts = splitNumberedRequirementText(blob);
    expect(parts.length).toBe(2);
    expect(extractLeadingRef(parts[0])).toBe('D16.3.1.1');
    expect(extractLeadingRef(parts[1])).toBe('D16.3.1.2');
  });
});