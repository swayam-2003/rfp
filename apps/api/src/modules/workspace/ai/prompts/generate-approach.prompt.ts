/**
 * 05 - Qualify: vertical approach plan.
 * Ported from XpediOo Studio genApproach().
 */
import {
  factsText,
  playbookText,
  type Fact,
  type Certificate,
  type Vertical,
} from './prompt-shared-plumbing';

export interface GenApproachInput {
  company: string;
  rfpTitle: string;
  buyer: string;
  complexity?: string;
  modules: string;
  summary?: string;
  deal?: Record<string, unknown>;
  vertical?: Vertical | null;
  verticalName?: string;
  facts: Fact[];
  certs: Certificate[];
}

export function buildGenApproachPrompt(input: GenApproachInput): string {
  const factsStr = factsText(input.facts, input.certs);
  const pbText = playbookText(input.vertical ?? null, input.verticalName);

  return `You are the bid manager at ${input.company} planning how to respond to an RFP.
${pbText}
RFP: ${input.rfpTitle || ''} from ${input.buyer || ''}. Complexity: ${input.complexity || 'unknown'}. Modules and question counts: ${input.modules || 'unknown'}.
What the buyer wants: ${input.summary || '-'}
Deal context: ${JSON.stringify(input.deal || {})}
Approved facts about our product:
${factsStr}
Write a practical plan. Use only facts above about our product; do not invent customers or certifications.
Return ONLY JSON: {"headline":"one sentence: how to win this","themes":["3-4 win themes tailored to this vertical"],"steps":["5-7 ordered steps to complete the response, naming who should handle which modules (e.g. Sales for commercials)"],"watch":["3-5 vertical-specific risks or compliance points to check"],"emphasis":"2-3 sentences the AI should keep in mind while drafting every answer for this RFP"}`;
}

export const GEN_APPROACH_SYSTEM = '';
