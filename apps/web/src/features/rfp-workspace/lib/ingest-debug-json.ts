import type { IngestParseResult } from '@/features/rfp-workspace/api/rfp-workspace-api'

export function downloadDebugJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function parseIngestDebugJson(raw: string): IngestParseResult {
  const data = JSON.parse(raw) as unknown
  if (Array.isArray(data)) {
    return {
      kind: 'text',
      fileName: 'debug.json',
      requirements: data as IngestParseResult['requirements'],
    }
  }
  if (data && typeof data === 'object') {
    const rec = data as Partial<IngestParseResult> & {
      questions?: IngestParseResult['requirements']
    }
    const requirements = rec.requirements ?? rec.questions ?? []
    return {
      kind: rec.kind === 'excel' ? 'excel' : 'text',
      fileName: rec.fileName || 'debug.json',
      card: rec.card,
      libraryPairs: rec.libraryPairs,
      requirements,
      previewRows: rec.previewRows,
      extraction: rec.extraction as IngestParseResult['extraction'],
    }
  }
  throw new Error('JSON must be an array of questions or { requirements: [] }')
}