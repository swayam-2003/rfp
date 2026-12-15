export type PreviewSheet = {
  name: string
  rows: string[][]
}

export type SourcePreview =
  | { kind: 'empty' }
  | { kind: 'text'; body: string }
  | { kind: 'sheets'; sheets: PreviewSheet[] }
  | { kind: 'table'; rows: string[][] }

const SHEET_MARK = /^\s*---\s*Sheet:\s*/im

export function buildSourcePreview(
  text: string | undefined,
  fileName?: string,
): SourcePreview {
  const raw = (text ?? '').trim()
  if (!raw) return { kind: 'empty' }

  if (SHEET_MARK.test(raw) || raw.includes('\n--- Sheet:')) {
    const sheets = parseSheetExport(raw)
    if (sheets.length) return { kind: 'sheets', sheets }
  }

  const lower = (fileName ?? '').toLowerCase()
  if (lower.endsWith('.csv') || looksLikeCsv(raw)) {
    const rows = parseDelimitedRows(raw, detectDelimiter(raw))
    if (rows.length > 1) return { kind: 'table', rows }
  }

  if (raw.includes('|') && raw.split('\n').some((l) => l.split('|').length >= 3)) {
    const rows = parseDelimitedRows(raw, '|')
    if (rows.length > 1) return { kind: 'table', rows }
  }

  return { kind: 'text', body: raw }
}

function parseSheetExport(text: string): PreviewSheet[] {
  const chunks = text.split(/\n---\s*Sheet:\s*/i).filter(Boolean)
  return chunks.map((chunk) => {
    const nl = chunk.indexOf('\n')
    const name = (nl >= 0 ? chunk.slice(0, nl) : chunk).trim()
    const body = nl >= 0 ? chunk.slice(nl + 1) : ''
    const delimiter = body.includes('|') ? '|' : detectDelimiter(body)
    const rows = parseDelimitedRows(body, delimiter)
    return { name: name || 'Sheet', rows }
  })
}

function detectDelimiter(sample: string): string {
  const first = sample.split('\n').find((l) => l.trim().length > 0) ?? ''
  const tab = (first.match(/\t/g) ?? []).length
  const comma = (first.match(/,/g) ?? []).length
  const pipe = (first.match(/\|/g) ?? []).length
  if (tab >= comma && tab >= pipe && tab > 0) return '\t'
  if (pipe > comma) return '|'
  return ','
}

function looksLikeCsv(text: string): boolean {
  const lines = text.split('\n').filter((l) => l.trim()).slice(0, 5)
  if (lines.length < 2) return false
  const delim = detectDelimiter(text)
  return lines.every((l) => l.includes(delim))
}

function parseDelimitedRows(text: string, delimiter: string): string[][] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter((line) => line.length > 0)
    .map((line) =>
      delimiter === ','
        ? splitCsvLine(line)
        : line.split(delimiter).map((c) => c.trim()),
    )
}

function splitCsvLine(line: string): string[] {
  const out: string[] = []
  let cur = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"'
        i++
      } else inQuotes = !inQuotes
      continue
    }
    if (ch === ',' && !inQuotes) {
      out.push(cur.trim())
      cur = ''
      continue
    }
    cur += ch
  }
  out.push(cur.trim())
  return out
}