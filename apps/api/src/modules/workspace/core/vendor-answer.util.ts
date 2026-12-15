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

function normalizeCompareText(raw: string): string {
  return raw.toLowerCase().replace(/\s+/g, ' ').trim();
}

/** True when the "answer" is basically the requirement text copied back. */
export function isEchoOfRequirement(answer: string, requirement: string): boolean {
  const a = normalizeCompareText(answer);
  const q = normalizeCompareText(requirement);
  if (!a || !q || a.length < 12) return false;
  if (a === q) return true;
  if (q.includes(a) && a.length >= q.length * 0.85) return true;
  if (a.includes(q) && q.length >= a.length * 0.85) return true;
  return false;
}

export function isMeaningfulBidderAnswer(
  raw: string,
  requirementText?: string,
): boolean {
  const answer = normalizeVendorAnswer(raw);
  if (answer.length < 12) return false;
  if (requirementText && isEchoOfRequirement(answer, requirementText)) return false;
  return true;
}