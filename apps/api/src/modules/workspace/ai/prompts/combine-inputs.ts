/**
 * 10 - Answer: combine colleague inputs.
 * Ported from XpediOo Studio combineInputs().
 */
import { factsText, type Fact, type Certificate } from './prompt-shared-plumbing';

export interface ColleagueReply {
  personName: string;
  compliance?: string;
  answer: string;
}

export function buildCombineInputsPrompt(
  buyer: string,
  company: string,
  questionText: string,
  currentDraft: string | null,
  replies: ColleagueReply[],
  facts: Fact[],
  certs: Certificate[],
): string {
  const repliesBlock = replies
    .map(
      (a) =>
        `Reply from ${a.personName}${a.compliance ? ' (marked ' + a.compliance + ')' : ''}:\n${a.answer || '(images only)'}`,
    )
    .join('\n\n');

  return `You are finalising one answer in an RFP response for ${buyer || 'the buyer'} on behalf of ${company}.
Write ONE concise answer to the question, built only from the inputs below and these approved facts:
${factsText(facts, certs)}
Rules: answer the question directly in the first sentence; keep every specific fact, number, module name and condition from the inputs; drop repetition, greetings and hedging; add nothing that isn't in the inputs or the facts; plain prose, no headings; aim for 40-90 words unless the question clearly needs more. If inputs contradict each other, keep the more cautious statement and add a final line starting "CHECK:" naming the conflict.

Question: ${questionText}

${currentDraft ? `Current draft:\n${currentDraft}\n\n` : ''}${repliesBlock}

Return only the answer text.`;
}

export const COMBINE_INPUTS_SYSTEM = '';
