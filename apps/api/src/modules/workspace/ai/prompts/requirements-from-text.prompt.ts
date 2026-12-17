import { RFP_INGEST_REQUIREMENTS_SYSTEM } from './rfp-ingest-standards.prompt';

export const REQS_FROM_TEXT_SYSTEM = RFP_INGEST_REQUIREMENTS_SYSTEM;

export function buildReqsFromTextPrompt(
  chunkText: string,
  partIndex: number,
  totalParts: number,
): string {
  return `This is part ${partIndex + 1} of ${totalParts} of the SAME RFP. Extract every technical-bid question in this slice. If the slice is only NIT/cover/commercial/eligibility, return {"requirements":[]}.

Return JSON only:
{"requirements":[{"ref":"","section":"","text":"","type":"Technical","mandatory":true}]}

DOCUMENT SLICE:
${chunkText}`;
}