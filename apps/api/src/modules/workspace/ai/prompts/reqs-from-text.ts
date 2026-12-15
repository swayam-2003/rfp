/**
 * 02 - Read the RFP: extract every requirement.
 * Ported from XpediOo Studio reqsFromText().
 */

export function buildReqsFromTextPrompt(
  chunkText: string,
  partIndex: number,
  totalParts: number,
): string {
  return `Extract every requirement the bidder must respond to from this part of an RFP. Include functional, technical, eligibility, commercial, legal, SLA and format requirements. Keep the buyer's numbering in "ref". Keep the original wording in "text" (do not summarise). Skip table-of-contents lines, cover text and duplicates.
type is one of: Functional, Technical, Eligibility, Commercial, Legal, SLA, Format.
mandatory is true when the text says shall/must/mandatory or is an eligibility criterion.
Return ONLY a JSON array: [{"ref":"","section":"","text":"","type":"","mandatory":true}]. Return [] if there are none.

RFP PART ${partIndex + 1} of ${totalParts}:
${chunkText}`;
}

export const REQS_FROM_TEXT_SYSTEM = '';
