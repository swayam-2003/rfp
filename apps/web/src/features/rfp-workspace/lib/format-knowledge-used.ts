import type { KnowledgeSourceUsed } from '@/lib/workspace/rfp-types'

const KIND_SHORT: Record<KnowledgeSourceUsed['kind'], string> = {
  library: 'Library',
  fact: 'Fact',
  source: 'Source',
}

export function formatKnowledgeSourceLine(
  source: KnowledgeSourceUsed,
  index: number,
): string {
  const kind = KIND_SHORT[source.kind]
  const label = source.label.trim() || source.id.slice(0, 8)
  const score =
    source.score != null && source.score > 0 ? ` · score ${source.score}` : ''
  return `#${index + 1} ${kind}: ${label}${score}`
}

export function formatKnowledgeUsedToast(sources: KnowledgeSourceUsed[]): string {
  if (!sources.length) return ''
  const lines = sources.slice(0, 4).map((s, i) => formatKnowledgeSourceLine(s, i))
  const more = sources.length > 4 ? ` (+${sources.length - 4} more)` : ''
  return `Knowledge used (${sources.length}): ${lines.join(' · ')}${more}`
}

export function formatKnowledgeUsedDetail(sources: KnowledgeSourceUsed[]): string {
  return sources.map((s, i) => formatKnowledgeSourceLine(s, i)).join('\n')
}