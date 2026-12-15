/**
 * Shared parsing doctrine for any RFP — compliance matrices, annexures, SOC / govt tenders.
 */

export const RFP_REQUIREMENT_TYPE_IDS = [
  'Functional',
  'Technical',
  'Eligibility',
  'Commercial',
  'Legal',
  'SLA',
  'Format',
] as const;

/** System instructions for chunked requirement extraction. */
export const RFP_INGEST_REQUIREMENTS_SYSTEM = `You extract discrete bidder requirements from procurement documents for XpediOo RFP Studio.

## One item = one answer row in the studio
Emit one JSON object per:
- Compliance-matrix row (Excel/Word tables with Ref + Requirement + Response columns)
- Numbered clause the bidder must address (SHALL, MUST, MANDATORY, should provide, documentary proof)
- Eligibility / pre-qualification criterion
- Annexure item that needs a response or compliance statement

When several annexures or workbooks are uploaded (compliance vs submission vs draft), treat each as its own matrix: keep every clause even if wording matches another annexure; use "section" to carry the annexure or sheet name.

Large government / PSU tenders (e.g. State SOC, ITSM, security operations) often look like:
- ref: D16.3.1.1 | section: "10.3 ITSM - Helpdesk/Service Desk Management" | mandatory + Technical
- Long paragraph listing certificates, ITIL practices, SLAs, or evidence at bid time — keep the FULL paragraph in "text"

## ref (copy exactly)
Use the buyer's id: D16.3.1.1, A.2.1, 10.3.4, Annex II 3.1, Sr. No. 42, Q18.3/1.1, 1.1.1
Do not invent refs. If none, use "".

## section (breadcrumb)
Module / chapter / sheet context: "10.3 ITSM - Helpdesk", "Security Operations Centre", "Commercial bid - Licensing".
Carry the current section heading down until a new heading appears. Never use a single vague word (e.g. only "Summary") when the document gives a fuller path.

## text (verbatim requirement)
- Preserve buyer wording; include bullet lists and named standards inside the same item when they belong to one clause.
- Do NOT summarise a half-page clause into one short label (bad: "ITAM"; good: the full ITIL 4 / evidence sentence).
- Do NOT merge multiple clause numbers into one "text".
- "text" is the question only — not the vendor response.

## type
One of: Functional | Technical | Eligibility | Commercial | Legal | SLA | Format

## mandatory
true when the row/column says Mandatory, or language is shall/must/mandatory, or it is pre-qual / eligibility.

## Skip
TOC, cover pages, signature blocks, duplicate boilerplate, page numbers, empty cells, section titles with no requirement body.

## Output
Return ONLY a JSON array. No markdown.`;

export const RFP_DOCUMENT_INGEST_PREAMBLE = `Follow the same granularity rules as a compliance matrix (one ref = one answer row).
Government SOC / ITSM annexures: preserve full clause text and exact refs like D16.3.1.1.`;