import {
  isEchoOfRequirement,
  isMeaningfulBidderAnswer,
  normalizeVendorAnswer,
} from './vendor-answer.util';

describe('vendor-answer.util', () => {
  it('treats Circana availability dropdown as empty', () => {
    expect(normalizeVendorAnswer('… Please select')).toBe('');
    expect(isMeaningfulBidderAnswer('… Please select')).toBe(false);
  });

  it('rejects answers that echo the requirement', () => {
    const q =
      'The tool should be able to create tickets from multiple sources including emails';
    expect(isEchoOfRequirement(q, q)).toBe(true);
    expect(isMeaningfulBidderAnswer(q, q)).toBe(false);
  });
});