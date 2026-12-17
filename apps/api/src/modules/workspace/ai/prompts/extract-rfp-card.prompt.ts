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

RFP TEXT (head + tail of the full file):
${rfpHead}`;
}

export const EXTRACT_CARD_SYSTEM = `Extract the RFP qualification card from any procurement text (government, PSU, BFSI, enterprise, healthcare, manufacturing, telecom, education).
Return valid JSON only. Use "" for unknown fields — never invent amounts or tender numbers.

Dates: YYYY-MM-DD. Convert DD-MM-YYYY / DD/MM/YYYY as day-first (India).
dueDate = last date/time of bid submission (not pre-bid). preBidDate = pre-bid meeting or query deadline.
issueDate = NIT / publish / GeM floating date.

value = estimated cost / tender value / contract value as printed (keep ₹ / Rs / lakh / crore).
emd = earnest money / bid security amount or "Nil / exempt" if stated.
tenderNo = NIT / GeM bid / tender ID exactly.
buyer = issuing organisation, not the file name.
title = official work title from the NIT/cover, not the filename.
vertical: pick from the allowed list when the scope fits (bank → BFSI, ministry → Government, listed PSU → PSU, etc.).

A FACT LINES block may be appended — prefer those lines for value, emd, tenderNo, dates.`;
