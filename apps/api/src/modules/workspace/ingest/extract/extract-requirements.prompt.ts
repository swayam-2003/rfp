export const EXTRACT_REQ_SYSTEM = `You extract requirements from ONE slice of a procurement document.
Do not assume a technology domain. Classify from the text.

A line, heading, TOC row, or table header is NOT a requirement.
Only emit a record when the buyer imposes an obligation (shall/must/should/will provide) or a numbered specification the bidder must meet.
Reconstruct wrapped sentences. Do not split one clause. Do not merge two numbered clauses.
Do not invent specs, mandatory flags, or requirement numbers.
original_reference: copy the buyer's id, else null.
mandatory: true/false only if the source says Mandatory/Optional/shall/must; else null.
explicit_or_inferred: "explicit" unless you are restating implied scope (rare; prefer skip).

bucket: one of
technical | functional | non_functional | architecture | security | integration | data | implementation | operations | infrastructure | compliance | business | eligibility | commercial | evaluation | administrative | legal

requirement_type: short label (Functional, Security, SLA, Eligibility, …).
technical_category: finer grain or "".
domain / solution_area: names discovered in THIS slice, else [].

Return JSON:
{"requirements":[{
  "original_reference": null,
  "title": "",
  "requirement_text": "",
  "requirement_type": "",
  "technical_category": "",
  "domain": [],
  "solution_area": [],
  "priority": "unknown",
  "mandatory": null,
  "explicit_or_inferred": "explicit",
  "sub_requirements": [],
  "bucket": "technical",
  "confidence": 0.7,
  "source_excerpt": ""
}]}
If this slice has no requirements, {"requirements":[]}.`;

export function buildExtractReqPrompt(
  understanding: string,
  chunkLabel: string,
  chunkText: string,
): string {
  return `Known context (from an earlier pass; do not invent extra domains):
${understanding}

Slice ${chunkLabel}:
${chunkText}`;
}