/** Parse model JSON that may be fenced, truncated, or an array vs object. */
export function parseLlmJson(raw: string): unknown {
  const trimmed = raw.trim();
  const candidates = [
    trimmed,
    unwrapFence(trimmed),
    firstJsonSpan(trimmed),
  ].filter(Boolean) as string[];
  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate);
    } catch {
      continue;
    }
  }
  throw new Error('Model did not return valid JSON');
}

export function unwrapRequirementRows(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== 'object') return [];
  const rec = data as Record<string, unknown>;
  for (const key of ['requirements', 'items', 'rows', 'clauses']) {
    if (Array.isArray(rec[key])) return rec[key] as unknown[];
  }
  return [];
}

function unwrapFence(raw: string): string | null {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return fenced?.[1]?.trim() ?? null;
}

function firstJsonSpan(raw: string): string | null {
  const startObj = raw.indexOf('{');
  const startArr = raw.indexOf('[');
  const start =
    startObj < 0
      ? startArr
      : startArr < 0
        ? startObj
        : Math.min(startObj, startArr);
  if (start < 0) return null;
  const endObj = raw.lastIndexOf('}');
  const endArr = raw.lastIndexOf(']');
  const end = Math.max(endObj, endArr);
  if (end <= start) return null;
  return raw.slice(start, end + 1);
}