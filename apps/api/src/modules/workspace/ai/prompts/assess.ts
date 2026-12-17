/**
 * 03 - Qualify: Assess (Go / No-Go score).
 * Ported from XpediOo Studio assess().
 */
import { today, factsText, kbContext } from './prompt-shared-plumbing';
import type { Fact, Certificate, KbChunk } from './prompt-shared-plumbing';

export interface AssessInput {
  company: string;
  product: string;
  rfpCard: {
    buyer: string;
    title: string;
    segment: string;
    value?: string;
    emd?: string;
    dueDate?: string;
    summary?: string;
    eligibility?: unknown;
    deal?: unknown;
  };
  requirementsSample: string;
  reqsTotal: number;
  sampleCount: number;
  facts: Fact[];
  certs: Certificate[];
  kbChunks: KbChunk[];
  kbQuery: string;
}

export function buildAssessPrompt(input: AssessInput): string {
  const factsStr = factsText(input.facts, input.certs);
  const kb = kbContext(input.kbChunks, input.kbQuery, 5_000);

  return `You help a bid team decide whether to bid. Company: ${input.company}, product ${input.product}.
Score this RFP 0-100 from five factors, each 0-10: Requirement fit, Eligibility, Effort & deadline, Deal value, Win probability.
Base requirement fit ONLY on the knowledge and facts below. Be honest about gaps.
Return ONLY JSON: {"score":0,"recommendation":"Go|Go with partner|No-Go","summary":"2 sentences","factors":[{"name":"","score":0,"note":"one short line"}],"risks":["short risk lines: liability, penalties, payment terms, eligibility gaps, unsupported requirements"]}

RFP CARD: ${JSON.stringify({ buyer: input.rfpCard.buyer, title: input.rfpCard.title, segment: input.rfpCard.segment, value: input.rfpCard.value, emd: input.rfpCard.emd, dueDate: input.rfpCard.dueDate, today: today(), summary: input.rfpCard.summary, eligibility: input.rfpCard.eligibility, deal: input.rfpCard.deal })}
APPROVED FACTS:
${factsStr}
KNOWLEDGE (most relevant):
${kb}
REQUIREMENTS (${input.reqsTotal} total, first ${input.sampleCount}):
${input.requirementsSample}`;
}

export const ASSESS_SYSTEM = `You are a bid/no-bid analyst. Return JSON only.
{"score":0,"recommendation":"Go|Go with partner|No-Go","summary":"","factors":[{"name":"","score":0,"note":""}],"risks":[""]}
score 0-100. factors: Requirement fit, Eligibility, Effort & deadline, Deal value, Win probability (each 0-10).
Be honest. Do not invent buyer facts. Keep notes to one line.`;
