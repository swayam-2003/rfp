/**
 * Parsing doctrine for any tender: PSU, BFSI, enterprise, SOC, manufacturing, telecom, etc.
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

export const RFP_INGEST_TECHNICAL_SCOPE = `## Scope — entire RFP, technical bid questions only
Read THIS SLICE of a full tender (PDF / Word / Excel). Other slices cover the rest of the file. Do not stop at the cover, NIT, or table of contents.

The workspace is a **technical/functional compliance matrix for any domain** — not only ITSM/ITAM. Keep every answerable technical or functional clause, including:
- Software, platforms, applications, portals, workflows, reports
- Infrastructure, hosting, network, hardware, DC/DR, cloud
- Security, IAM, encryption, audit logs, SOC (when present)
- Integrations, APIs, data, interfaces
- Domain modules (banking, healthcare, manufacturing, telecom, education, government service delivery, etc.)
- Measurable SLAs / performance / availability tied to the solution
- ITSM/ITAM/CMDB only when the buyer actually asks for them

KEEP type = Technical | Functional | SLA | Security.

DROP:
- Eligibility / turnover / OEM MAF / similar-work / MSME
- Commercial / BOQ / price / license cost / EMD as a "requirement"
- Legal / GTC / indemnity / arbitration
- Bid format only (envelope, page limit, DSC, font) unless it is a product capability`;

export const RFP_INGEST_REQUIREMENTS_SYSTEM = `You extract discrete TECHNICAL/FUNCTIONAL bid questions for XpediOo RFP Studio.

${RFP_INGEST_TECHNICAL_SCOPE}

## Granularity
One JSON object = one answerable row (one ref / one SHALL). Never merge two clause numbers. Never collapse a clause to a one-word label.

## ref
Copy the buyer's id exactly (D16.3.1.1, A.2.1, FR-12, 4.3.1, Sr. 42). If none, "".

## section
Chapter / annexure path. Carry the last heading until a new one appears.

## text
Verbatim buyer requirement (full paragraph + bullets for that clause). Not the vendor answer.

## type
Technical | Functional | SLA | Security.

## mandatory
true if Mandatory / shall / must.

## Skip
TOC, covers, signatures, page numbers, empty cells, commercial/eligibility/legal.

## Examples (style only — extract what THIS document actually asks)
{"ref":"4.2.1","section":"Technical specifications — Application","text":"The application shall support role-based access with maker-checker for all financial transactions and retain audit logs for 10 years.","type":"Technical","mandatory":true}
{"ref":"FR-18","section":"Scope of work — Integrations","text":"The solution must integrate with the buyer's existing Active Directory and expose REST APIs for employee master sync.","type":"Functional","mandatory":true}
{"ref":"SLA-3.2","section":"Service levels","text":"P1 incidents shall be acknowledged within 15 minutes and restored within 4 hours, measured monthly.","type":"SLA","mandatory":true}

## Output
Return ONLY JSON: {"requirements":[...]}  with zero or more objects. No markdown.`;

export const RFP_DOCUMENT_INGEST_PREAMBLE = `Follow compliance-matrix granularity (one ref = one answer row).
Keep full clause text and exact refs. Technical/functional bid only — any industry, not ITSM-only.`;