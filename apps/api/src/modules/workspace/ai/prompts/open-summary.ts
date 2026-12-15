/**
 * 14 - Leadership: management summary narrative.
 * Ported from XpediOo Studio openSummary().
 */
import { today } from './prompt-shared-plumbing';

export interface OpenSummaryInput {
  factsJson: string;
}

export function buildOpenSummaryPrompt(input: OpenSummaryInput): string {
  return `Write an executive summary of this RFP for top management at Eximietas (product: XpediOo). Plain, direct business English, no hype. Use only the facts given; do not invent numbers. Return JSON {"text":"3 to 5 sentences: what the buyer wants, where the bid stands, and the main thing that will decide it","asks":["up to 3 concrete decisions or actions leadership needs to take, each one sentence; empty list if none"]}.

Facts:
${input.factsJson}`;
}

export const OPEN_SUMMARY_SYSTEM = '';

export { today };
