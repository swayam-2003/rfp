const TECH =
  /\b(shall|must|should|required|specification|functional|technical|scope of work|sow|sla|integration|api|architecture|security|hosting|infrastructure|network|application|software|hardware|platform|module|compliance matrix|annexure)\b/i;
const COMMERCIAL =
  /\b(emd|earnest|boq|price schedule|pricing|commercial bid|turnover|gst invoice|bid\s+security|eligibility|pre-?qual|tender fee)\b/i;

export function looksTechnicalRequirementChunk(text: string): boolean {
  const t = text.slice(0, 4000);
  if (COMMERCIAL.test(t) && !TECH.test(t)) return false;
  if (TECH.test(t)) return true;
  return /\d+\.\d+/.test(t) && t.length > 200;
}

export function cosine(a: number[], b: number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  const d = Math.sqrt(na) * Math.sqrt(nb);
  return d ? dot / d : 0;
}

export const TECHNICAL_EMBED_QUERY =
  'technical functional specifications scope of work software hardware network security SLA architecture integration compliance matrix annexure requirement shall must';
export const COMMERCIAL_EMBED_QUERY =
  'commercial price BOQ EMD earnest money eligibility turnover GST invoice bid security payment terms financial bid';

export function keepTechnicalChunk(
  text: string,
  techScore: number,
  commercialScore: number,
): boolean {
  if (looksTechnicalRequirementChunk(text)) return true;
  return techScore - commercialScore >= -0.02 && techScore > 0.12;
}