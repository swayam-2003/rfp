import {
  isMeaningfulBidderAnswer,
  normalizeVendorAnswer,
} from './vendor-answer.util';

describe('vendor-answer.util', () => {
  it('treats Circana availability dropdown as empty', () => {
    expect(normalizeVendorAnswer('… Please select')).toBe('');
    expect(isMeaningfulBidderAnswer('… Please select')).toBe(false);
  });
});