import type { KnowledgeSourceUsed } from '@/lib/workspace/rfp-types'

function sourceKey(source: KnowledgeSourceUsed): string {
  return source.snippet.toLowerCase().replace(/\s+/g, ' ').trim()
}

/** Hides duplicate library rows already saved on a requirement (older drafts). */
export function dedupeKnowledgeSources(
  sources: KnowledgeSourceUsed[] | undefined,
): KnowledgeSourceUsed[] {
  if (!sources?.length) return []
  const seen = new Set<string>()
  const seenIds = new Set<string>()
  const out: KnowledgeSourceUsed[] = []
  for (const source of sources) {
    if (seenIds.has(source.id)) continue
    const key = sourceKey(source)
    if (key && seen.has(key)) continue
    seenIds.add(source.id)
    if (key) seen.add(key)
    out.push(source)
  }
  return out
}