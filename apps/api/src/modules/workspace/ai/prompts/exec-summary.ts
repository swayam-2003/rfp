/**
 * 12 - Export: executive summary.
 * Ported from XpediOo Studio execSummary().
 */
import {
  factsText,
  kbContext,
  type Fact,
  type Certificate,
  type KbChunk,
} from './prompt-shared-plumbing';
import { isDeviation } from './rating';

export interface ExecSummaryInput {
  company: string;
  product: string;
  buyer: string;
  rfpTitle: string;
  summary: string;
  facts: Fact[];
  certs: Certificate[];
  kbChunks: KbChunk[];
  totalReqs: number;
  deviationCount: number;
  deviationList: string;
  dealNotes?: string;
}

export function buildExecSummaryPrompt(input: ExecSummaryInput): string {
  const factsStr = factsText(input.facts, input.certs);
  const kb = kbContext(
    input.kbChunks,
    (input.summary || '') + ' ' + (input.rfpTitle || ''),
    4_000,
  );

  return `Write a one-page executive summary for ${input.company}'s response to ${input.buyer}'s RFP "${input.rfpTitle}". Address the buyer's goals: ${input.summary || ''}.
Use only these facts:
${factsStr}
Knowledge:
${kb}
Compliance: ${input.totalReqs} requirements, ${input.deviationCount} deviations (${input.deviationList}).
Deal notes: ${input.dealNotes || ''}.
Structure: understanding of needs, our solution, why ${input.product}, delivery approach, commitment. 250-350 words, plain paragraphs, no markdown symbols.`;
}

export { isDeviation };

export const EXEC_SUMMARY_SYSTEM = '';
