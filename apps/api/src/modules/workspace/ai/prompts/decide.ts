/**
 * 04 - Qualify: decision and regret letter.
 * Ported from XpediOo Studio decide().
 */

export function buildRegretLetterPrompt(
  company: string,
  buyer: string,
  title: string,
  tenderNo: string,
): string {
  return `Write a short, polite regret letter from ${company} to ${buyer} declining to bid on "${title}" (${tenderNo || ''}). Thank them, keep the door open for future opportunities, 120 words max. Plain text with a subject line.`;
}

export const DECIDE_SYSTEM = '';
