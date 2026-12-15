/**
 * 18 - Add modules to an RFP.
 * Ported from XpediOo Studio amGenerate().
 */
import { playbookText, type Vertical } from './prompt-shared-plumbing';
import { aiAsk } from './writer-generate';

export interface AmGenerateInput {
  buyer: string;
  vertical: string;
  rfpTitle: string;
  summary: string;
  complexity: string;
  playbook: Vertical | null;
  moduleName: string;
  count: number;
  partIndex: number;
  includeAiQs: boolean;
  alreadySnippet?: string;
}

export function buildAmGeneratePrompt(input: AmGenerateInput): string {
  const ctx = `Buyer: ${input.buyer || 'the buyer'} (${input.vertical || 'unspecified vertical'}). RFP: ${input.rfpTitle || ''}. Need: ${input.summary || '-'}. Complexity: ${input.complexity || 'Standard'}.
${playbookText(input.playbook, input.vertical)}`;

  return `You are adding to an RFP that a buyer will issue to software vendors. ${ctx}
Write ${input.count} clear, testable requirements for the module "${input.moduleName}"${input.partIndex ? ` (part ${input.partIndex + 1}; avoid repeating basics already likely covered)` : ''}. Use buyer language ("The solution shall…" for mandatory, "The solution should…" for desirable). Reflect this vertical's regulations and priorities where relevant.${aiAsk(input.moduleName, input.includeAiQs)} One requirement per item, no numbering, no vendor names.${input.alreadySnippet ? `\nThe RFP already has these requirements for this module; do not repeat or reword them:\n${input.alreadySnippet}` : ''}
Return ONLY JSON: [{"text":"","mandatory":true,"type":"Functional|Technical|Security|SLA|Commercial|Legal"}]`;
}

export const AM_GENERATE_SYSTEM = '';
