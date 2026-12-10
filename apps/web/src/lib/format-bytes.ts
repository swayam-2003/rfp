export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '—'
  if (bytes === 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB'] as const
  const exp = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  const value = bytes / 1024 ** exp
  const digits = exp === 0 ? 0 : value < 10 ? 1 : 0
  return `${value.toFixed(digits)} ${units[exp]}`
}

export function mimeLabel(mimeType: string): string {
  const map: Record<string, string> = {
    'application/pdf': 'PDF',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'Document',
    'application/msword': 'Document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'Spreadsheet',
    'application/vnd.ms-excel': 'Spreadsheet',
    'text/plain': 'Text',
    'application/zip': 'Archive',
  }
  return map[mimeType] ?? mimeType.split('/').pop()?.toUpperCase() ?? 'File'
}