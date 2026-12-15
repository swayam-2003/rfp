/**
 * 15 - Knowledge hub: product gaps grouped into features.
 * Ported from XpediOo Studio gapsGroup().
 */

export interface GapItem {
  i: number;
  rfp: string;
  ref: string;
  req: string;
  missing: string;
  type: string;
}

export function buildGapsGroupPrompt(items: GapItem[]): string {
  return `You group product gaps captured from RFP answers into product features to build. Group items that ask for the same capability, even if worded differently. Return JSON {"groups":[{"feature":"short feature name, max 8 words","why":"one sentence on what buyers want","items":[indexes]}]}. Every index appears exactly once. Order groups by number of distinct RFPs, highest first.

Items:
${JSON.stringify(items)}`;
}

export const GAPS_GROUP_SYSTEM = '';
