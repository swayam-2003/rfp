/**
 * 01 - Read the RFP: pull out the RFP card.
 * Ported from XpediOo Studio extractCard().
 */
import { today, type Vertical } from './prompt-shared-plumbing';

export interface ExtractCardInput {
  verticals: Vertical[];
}

export function buildExtractCardPrompt(
  rfpHead: string,
  input: ExtractCardInput,
): string {
  const vertNames = input.verticals.map((v) => v.name).join(' | ') || '""';
  return `Read this RFP / tender and extract its key facts. Use "" when a fact is not stated. Dates as YYYY-MM-DD. Today is ${today()}.
Return ONLY JSON:
{"buyer":"","title":"","tenderNo":"","segment":"Government|PSU|BFSI|Enterprise|Other","vertical":"one of: ${vertNames} or \\"\\"","value":"","emd":"","issueDate":"","preBidDate":"","dueDate":"","mode":"Portal (name)|Email|Physical|…","contact":"","validity":"","summary":"2-3 plain sentences on what the buyer wants",
"eligibility":[{"criterion":"","evidence":"document that proves it"}],
"checklist":["format and submission instructions the bidder must follow, e.g. page limits, annexure formats, signed and stamped pages, separate technical and commercial bids, DSC"]}

RFP TEXT:
${rfpHead}`;
}

export const EXTRACT_CARD_SYSTEM = '';
