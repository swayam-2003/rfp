/**
 * 17 - RFP writer: generate questions for a buyer RFP.
 * Ported from XpediOo Studio writerGenerate().
 */
import { playbookText, type Vertical } from './prompt-shared-plumbing';

const AI_SKIP = /commercial|licen[cs]ing|implementation|training/i;

export function aiAsk(moduleName: string, includeAiQs: boolean): string {
  if (!includeAiQs) return '';
  if (/\bAI\b|artificial intelligence|automation/i.test(moduleName)) {
    return " This module is about AI: cover AI use cases (classification, prediction, generative assistance, virtual agents, agentic automation), how AI can be switched on or off per use case, human approval of AI actions, explainability and audit trail of AI decisions, accuracy measurement, where models run and where data goes (including on-premises or private models), data privacy and no training on the buyer's data without consent, and AI usage limits and cost.";
  }
  if (AI_SKIP.test(moduleName)) return '';
  return ' Make about one in four requirements about how the solution applies AI within this module (for example AI-based classification, prediction, recommendations, generative summaries or drafting, natural-language interaction or automated remediation), stated as testable buyer requirements, including human review where AI acts.';
}

export interface WriterGenerateInput {
  buyer: string;
  vertical: string;
  rfpTitle: string;
  need: string;
  complexity: string;
  playbook: Vertical | null;
  moduleName: string;
  count: number;
  partIndex: number;
  includeAiQs: boolean;
  existingReqsSnippet?: string;
}

export function buildWriterGeneratePrompt(
  input: WriterGenerateInput,
): string {
  const ctx = `Buyer: ${input.buyer || 'the buyer'} (${input.vertical || 'unspecified vertical'}). RFP: ${input.rfpTitle || ''}. Need: ${input.need || '-'}. Complexity: ${input.complexity}.
${playbookText(input.playbook, input.vertical)}`;

  return `You are writing an RFP that a buyer will issue to software vendors. ${ctx}
Write ${input.count} clear, testable requirements for the module "${input.moduleName}"${input.partIndex ? ` (part ${input.partIndex + 1}; avoid repeating basics already likely covered)` : ''}. Use buyer language ("The solution shall…" for mandatory, "The solution should…" for desirable). Reflect this vertical's regulations and priorities where relevant.${aiAsk(input.moduleName, input.includeAiQs)} One requirement per item, no numbering, no vendor names.${input.existingReqsSnippet ? `\nThe RFP already has these requirements for this module from the standard template; add only what is missing for this buyer and vertical, and do not repeat or reword them:\n${input.existingReqsSnippet}` : ''}
Return ONLY JSON: [{"text":"","mandatory":true,"type":"Functional|Technical|Security|SLA|Commercial|Legal"}]`;
}

export function buildWriterSectionsPrompt(
  ctx: string,
  vertical: string,
  wantedSections: string[],
): string {
  return `For this RFP: ${ctx}
Return ONLY JSON with these keys only if requested (${wantedSections.join(', ')}):
{"instructions":["6-10 instructions to bidders: format, submission, queries, validity"],"eligibility":[{"criterion":"","evidence":""}],"evaluation":[{"criterion":"","weight":"e.g. 20%"}],"commercial":["how bidders must quote: line items, years, taxes"],"sla":["service levels and penalties"],"terms":["key terms and conditions"]}
Keep them typical for ${vertical || 'this kind of buyer'} in India; no invented law names.`;
}

export const WRITER_GENERATE_SYSTEM = '';
