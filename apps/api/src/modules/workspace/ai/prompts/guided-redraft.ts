/**
 * 08 - Answer: guided redraft (your note to the AI).
 * Ported from XpediOo Studio guidedRedraft().
 */
import { factsText, type Fact, type Certificate } from './prompt-shared-plumbing';

export function buildGuidedRedraftPrompt(
  product: string,
  company: string,
  questionText: string,
  currentAnswer: string,
  specialistNote: string,
  facts: Fact[],
  certs: Certificate[],
): string {
  return `You are writing an RFP answer for ${product} by ${company}.
Question: ${questionText}

Current answer (keep everything in it unless the instruction says otherwise):
${currentAnswer || '(none yet)'}

Instruction from the product specialist (treat the facts in it as confirmed): ${specialistNote}

Approved facts you may also use:
${factsText(facts, certs)}

Write the improved answer: weave the instruction in naturally, keep the compliance stance, add no other claims. Usually 40-140 words, plain sentences, no markdown headings. Return only the answer text.`;
}

export const GUIDED_REDRAFT_SYSTEM = '';
