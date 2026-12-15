/**
 * 07 - Answer: quick rewrites (Shorter / More detail / Formal).
 * Ported from XpediOo Studio rewriteCurrent().
 */
import { factsText, type Fact, type Certificate } from './prompt-shared-plumbing';

export function buildRewriteCurrentPrompt(
  instruction: string,
  questionText: string,
  currentAnswer: string,
  facts: Fact[],
  certs: Certificate[],
): string {
  return `Rewrite this RFP answer. ${instruction}
Keep every fact; add none that aren't in the original or these approved facts:
${factsText(facts, certs)}

Question: ${questionText}

Answer:
${currentAnswer}

Return only the rewritten answer text.`;
}

export const REWRITE_CURRENT_SYSTEM = '';
