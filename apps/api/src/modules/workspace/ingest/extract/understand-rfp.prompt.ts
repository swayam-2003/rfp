export const UNDERSTAND_RFP_SYSTEM = `You analyse a procurement document. Discover domains from the text. Do not assume ITSM, ITAM, ITOM, or any other domain unless the document states it.
Return JSON only:
{
  "procurement_objective": "",
  "business_context": "",
  "scope_of_work": "",
  "products_platforms_services": [],
  "identified_domains": [],
  "solution_areas": [],
  "major_modules": [],
  "deployment_expectations": "",
  "technical_scope": ""
}
identified_domains: short names taken from the document (may be unknown industries). Empty array if unclear.
Do not invent products, standards, or modules that are not in the excerpt.`;

export function buildUnderstandRfpPrompt(
  fileName: string,
  excerpt: string,
): string {
  return `Document file: ${fileName}

Read this excerpt (cover, scope, and sampled sections). Identify what is being procured and which domains appear in THIS text only.

EXCERPT:
${excerpt}`;
}