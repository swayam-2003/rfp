/**
 * 06 - Answer: Draft with AI (the main answering engine).
 * Ported from XpediOo Studio draftReqs().
 */
import {
  factsText,
  playbookText,
  type Fact,
  type Certificate,
  type Vertical,
} from './prompt-shared-plumbing';

export interface DraftReqsInput {
  company: string;
  product: string;
  buyer: string;
  segment: string;
  rfpTitle: string;
  dealNotes?: string;
  competitors?: string;
  themes: string[];
  vertical?: Vertical | null;
  verticalName?: string;
  approachEmphasis?: string;
  tone: string;
  facts: Fact[];
  certs: Certificate[];
  kbText: string;
  requirements: Array<{ id: string; ref?: string; text: string }>;
  instruction?: string;
}

export const DRAFT_REQS_SYSTEM = `You are a bid writer drafting RFP answers. Write each answer ONLY from the APPROVED FACTS and KNOWLEDGE provided. Never invent capabilities, numbers, certifications or customer names. If the knowledge does not support an answer: compliance "Needs input", confidence "Low", answer "", source "No source found". compliance must be exactly one of: Fully Compliant, Partially Compliant, Customisation, Third-party, Roadmap, Not Compliant, Needs input. confidence: High = knowledge states it directly; Medium = reasonably inferred; Low = weak support.`;

export function buildDraftReqsPrompt(input: DraftReqsInput): string {
  const factsStr = factsText(input.facts, input.certs);
  const winCtx = [
    input.dealNotes,
    input.competitors ? 'Competitors: ' + input.competitors : '',
    ...input.themes,
  ]
    .filter(Boolean)
    .join(' | ') || 'none given';

  const vertBlock = input.vertical
    ? playbookText(input.vertical, input.verticalName) +
      "\nTailor wording and emphasis to this vertical (its regulations and priorities) without claiming anything the facts do not support."
    : '';

  const emphasisBlock = input.approachEmphasis
    ? '\nFor this RFP: ' + input.approachEmphasis
    : '';

  const reqsJson = JSON.stringify(
    input.requirements.map((x) => ({
      id: x.id,
      ref: x.ref ?? '',
      text: String(x.text).slice(0, 1500),
    })),
  );

  return `You are the bid writer for ${input.company}, responding to an RFP from "${input.buyer}" (${input.segment || 'enterprise'}). RFP title: ${input.rfpTitle || ''}.
Win themes / deal notes: ${winCtx}.
${vertBlock}${emphasisBlock}
Write each answer ONLY from the APPROVED FACTS and KNOWLEDGE below. Never invent capabilities, numbers, certifications or customer names.
If the knowledge does not support an answer: compliance "Needs input", confidence "Low", answer "", source "No source found".
compliance must be exactly one of: Fully Compliant, Partially Compliant, Customisation, Third-party, Roadmap, Not Compliant, Needs input.
confidence: High = knowledge states it directly; Medium = reasonably inferred; Low = weak support.
Style: ${input.tone}. Refer to the product as ${input.product}. Usually 40–120 words; plain sentences, no markdown headings.${input.instruction ? '\nExtra instruction: ' + input.instruction : ''}

APPROVED FACTS (use these exact values):
${factsStr}

KNOWLEDGE:
${input.kbText}

REQUIREMENTS:
${reqsJson}

Return ONLY a JSON array, one object per requirement: [{"id":"...","answer":"...","compliance":"...","confidence":"High|Medium|Low","source":"which knowledge item(s) you used"}]`;
}
