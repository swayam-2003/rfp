const FACT_LINE =
  /\b(estimated\s+(cost|value)|tender\s+(value|amount|fee|cost)|contract\s+value|emd|earnest\s+money|bid\s+security|nit|tender\s+no|gem\s+bid|due\s+date|last\s+date|pre-?bid|validity|geM)\b/i;

const INR =
  /(?:(?:rs\.?|inr|₹)\s*[\d,]+(?:\.\d+)?(?:\s*(?:lakh|lac|crore|cr))?|\d[\d,]*(?:\.\d+)?\s*(?:lakh|lac|crore|cr))/i;

export function collectTenderFactSnippets(text: string, maxLines = 36): string {
  const lines = text.split(/\n+/).map((l) => l.replace(/\s+/g, ' ').trim());
  const hits: string[] = [];
  for (const line of lines) {
    if (line.length < 12 || line.length > 280) continue;
    if (FACT_LINE.test(line) || (INR.test(line) && /emd|estimated|tender|value|fee/i.test(line))) {
      hits.push(line);
      if (hits.length >= maxLines) break;
    }
  }
  return hits.join('\n');
}

export function heuristicTenderFacts(text: string): Record<string, string> {
  const blob = collectTenderFactSnippets(text, 80);
  return {
    value: firstMatch(
      blob,
      /(?:estimated\s+(?:cost|value)|tender\s+(?:value|amount)|contract\s+value)\s*[:\-]?\s*([^\n]{4,80})/i,
    ),
    emd: firstMatch(
      blob,
      /(?:emd|earnest\s+money(?:\s+deposit)?|bid\s+security)\s*[:\-]?\s*([^\n]{4,80})/i,
    ),
    tenderNo: firstMatch(
      blob,
      /(?:tender\s*(?:no|number|id)|nit\s*no|gem\s*bid(?:\s*no)?)\s*[:\-]?\s*([A-Z0-9][A-Z0-9\/\-_.]{3,40})/i,
    ),
  };
}

function firstMatch(text: string, re: RegExp): string {
  const m = text.match(re);
  return m?.[1]?.trim().replace(/[.;]+$/, '') ?? '';
}

export function mergeCardFacts(
  card: Record<string, string>,
  facts: Record<string, string>,
): Record<string, string> {
  const out = { ...card };
  for (const [key, value] of Object.entries(facts)) {
    if (value && !String(out[key] ?? '').trim()) out[key] = value;
  }
  return out;
}