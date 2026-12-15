/**
 * 02 - Read the RFP: extract every requirement (chunked).
 */
import { RFP_INGEST_REQUIREMENTS_SYSTEM } from './rfp-ingest-standards.prompt';

export const REQS_FROM_TEXT_SYSTEM = RFP_INGEST_REQUIREMENTS_SYSTEM;

export function buildReqsFromTextPrompt(
  chunkText: string,
  partIndex: number,
  totalParts: number,
): string {
  return `Extract every bidder requirement from this slice of the document.

Return ONLY a JSON array:
[{"ref":"","section":"","text":"","type":"Technical","mandatory":true}]

- "type" is one of: Functional, Technical, Eligibility, Commercial, Legal, SLA, Format
- If this slice has no requirements, return []
- Part ${partIndex + 1} of ${totalParts}: read headings at the top of the slice for "section" context before numbered clauses

DOCUMENT SLICE:
${chunkText}`;
}