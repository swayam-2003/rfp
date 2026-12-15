/**
 * 16 - Settings: vertical playbook auto-fill.
 * Ported from XpediOo Studio editVert().
 */

export function buildEditVertPrompt(verticalName: string): string {
  return `For IT service management / IT asset management / AIOps / GRC software RFPs issued by buyers in the "${verticalName}" vertical in India, describe briefly and factually. Return ONLY JSON {"approach":"2-3 sentences","regs":"comma-separated regulations and standards commonly cited","priorities":"comma-separated","modules":"typical modules separated by semicolons","evaluation":"1-2 sentences"}. Do not invent regulation names; leave a field "" if unsure.`;
}

export const EDIT_VERT_SYSTEM = '';
