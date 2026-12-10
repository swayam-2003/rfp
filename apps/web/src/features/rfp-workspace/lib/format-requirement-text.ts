/** Break dense RFP blobs into readable blocks for the Answer step preview. */
export function splitRequirementBlocks(text: string): string[] {
  const trimmed = text.trim()
  if (!trimmed) return []

  const byClause = trimmed
    .split(/(?=\b\d+\.\d+(?:\.\d+)?\.?\s)/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 12)

  if (byClause.length > 1) return byClause

  const bySentence = trimmed
    .split(/(?<=[.!?])\s+(?=[A-Z0-9(])/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 40)

  if (bySentence.length > 1) return bySentence

  return [trimmed]
}

export function requirementPreviewLine(text: string, max = 120): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  if (flat.length <= max) return flat
  return `${flat.slice(0, max - 1)}…`
}