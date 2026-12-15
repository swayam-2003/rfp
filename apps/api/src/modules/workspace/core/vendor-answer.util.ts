/** Excel availability dropdown placeholders — not real bidder answers. */
export function isPlaceholderVendorAnswer(raw: string): boolean {
  const t = raw.trim();
  if (t.length < 4) return true;
  if (/please select|select\.\.\.|^…|^\.{2,}$/i.test(t)) return true;
  if (/^(yes|no|n\/a|na|tbd|pending|-)$/i.test(t)) return true;
  return false;
}

export function normalizeVendorAnswer(raw: string): string {
  const t = raw.trim();
  if (isPlaceholderVendorAnswer(t)) return '';
  return t;
}

export function isMeaningfulBidderAnswer(raw: string): boolean {
  return normalizeVendorAnswer(raw).length >= 12;
}