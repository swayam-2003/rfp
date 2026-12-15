/**
 * 13 - Emails & outcome: stakeholder emails.
 * Ported from XpediOo Studio genEmails().
 */

export type EmailTeam = 'sales' | 'impl' | 'product' | 'mgmt';

const WHO: Record<EmailTeam, string> = {
  sales: '- sales: status, win themes, deviations the customer may push back on and how to answer, competitor notes, next customer touchpoints (pre-bid, demo, presentation).',
  impl: '- impl: scope committed, customisations and integrations promised, SLAs/support, timelines, deployment model, penalties to watch.',
  product:
    '- product: every Partial/Customisation/Roadmap/Not Compliant item, promised dates, and feature requests; ask for confirmation of roadmap dates.',
  mgmt: '- mgmt: deal value, discount and approval, Go/No-Go score and reason, top risks, deviations signed off, decision or resources needed. Max 150 words.',
};

export interface GenEmailsInput {
  company: string;
  senderName: string;
  buyer: string;
  rfpTitle: string;
  tenderNo?: string;
  stage?: string;
  teams: EmailTeam[];
  dataJson: string;
}

export function buildGenEmailsPrompt(input: GenEmailsInput): string {
  const teamDirectives = input.teams.map((k) => WHO[k]).join('\n');
  const returnShape = input.teams
    .map((k) => `"${k}":{"subject":"","body":""}`)
    .join(',');

  const stageLabel = ['Submitted', 'Won', 'Lost'].includes(input.stage ?? '')
    ? 'submitting'
    : 'completing';

  return `Draft ${input.teams.length === 1 ? 'one internal email' : input.teams.length + ' internal emails'} from the bid manager at ${input.company} after ${stageLabel} the response to ${input.buyer}'s RFP "${input.rfpTitle}" (${input.tenderNo || 'no ref'}). Each email is crisp, scannable, uses short bullet lines with "- ", and ends with clear asks. No markdown bold. Sign off as "${input.senderName || 'Bid team'}".
DATA:
${input.dataJson}
IMPORTANT: finalAnswers are the submitted, approved position and override earlyRisksFromQualify and any earlier notes. Never call an item unconfirmed, unsupported or a gap if its final answer is Full. Mention an early risk only if the final answers still leave it open. Use the live stats for counts.
Write for:
${teamDirectives}
Return ONLY JSON: {${returnShape}}`;
}

export const GEN_EMAILS_SYSTEM = '';
