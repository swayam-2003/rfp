/**
 * 09 - Answer: SME confirm writes the buyer answer.
 * Ported from XpediOo Studio smeWrite().
 */
import { factsText, type Fact, type Certificate } from './prompt-shared-plumbing';
import { smeLead } from './rating';

export function buildSmeWritePrompt(
  company: string,
  product: string,
  questionText: string,
  verdictLabel: string,
  verdictKey: string,
  note: string,
  earlierDraft: string,
  facts: Fact[],
  certs: Certificate[],
  buyer?: string,
): string {
  const lead = smeLead(verdictKey);
  return `A subject-matter expert at ${company} has confirmed a capability for an RFP question. Write the answer that goes to the buyer.
QUESTION: ${String(questionText || '').slice(0, 1500)}
SME CONFIRMATION: ${verdictLabel}${note ? ' — ' + note : ''}
${earlierDraft ? 'EARLIER DRAFT (may be partly right; the SME confirmation wins): ' + String(earlierDraft).slice(0, 1200) : ''}
APPROVED FACTS:
${factsText(facts, certs)}
Rules: start with "${lead}" then 1–3 plain sentences that explain how ${product} meets it, using only the SME confirmation, the note, the earlier draft where it agrees, and the approved facts. Never add capabilities, numbers, integrations or certifications they do not state. Do not mention the SME or write "to confirm". ${buyer ? 'Buyer: ' + buyer + '.' : ''}
Also give a short name for this capability (max 6 words) to store as a fact.
Return JSON {"answer":"","fact":""}`;
}

export const SME_WRITE_SYSTEM = '';
