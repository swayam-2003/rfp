import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { SourceEntry } from '@/features/knowledge/knowledge-types'
import { buildSourcePreview } from '@/features/knowledge/source-preview'

type Props = {
  source: SourceEntry | null
  onClose: () => void
}

export function SourceDocumentPreviewDialog({ source, onClose }: Props) {
  const [filter, setFilter] = useState('')
  const preview = useMemo(
    () => (source ? buildSourcePreview(source.text, source.name) : { kind: 'empty' as const }),
    [source],
  )

  if (!source) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal
      aria-labelledby="source-preview-title"
    >
      <div className="flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div className="min-w-0">
            <h3 id="source-preview-title" className="truncate font-semibold">
              {source.name ?? 'Document'}
            </h3>
            <p className="text-xs text-muted-foreground">
              {source.chars
                ? `${Math.round(source.chars / 1000)}k characters stored`
                : 'Knowledge hub source'}
              {source.restricted ? ' · Restricted' : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {(preview.kind === 'sheets' || preview.kind === 'table') && (
              <Input
                className="h-8 w-44 text-sm"
                placeholder="Filter rows…"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
            )}
            <Button type="button" size="sm" variant="ghost" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-auto p-4">
          {preview.kind === 'empty' ? (
            <p className="text-sm text-muted-foreground">
              No preview text is stored for this file. Re-upload it to extract content, or open
              the original from your archive.
            </p>
          ) : null}

          {preview.kind === 'text' ? (
            <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-foreground">
              {preview.body}
            </pre>
          ) : null}

          {preview.kind === 'table' ? (
            <DataTable rows={preview.rows} filter={filter} />
          ) : null}

          {preview.kind === 'sheets' && preview.sheets.length === 1 ? (
            <div>
              <h4 className="mb-2 text-sm font-medium">{preview.sheets[0].name}</h4>
              <DataTable rows={preview.sheets[0].rows} filter={filter} />
            </div>
          ) : null}

          {preview.kind === 'sheets' && preview.sheets.length > 1 ? (
            <Tabs defaultValue={preview.sheets[0]?.name ?? '0'}>
              <TabsList className="mb-3 flex h-auto flex-wrap justify-start gap-1">
                {preview.sheets.map((sheet) => (
                  <TabsTrigger key={sheet.name} value={sheet.name} className="text-xs">
                    {sheet.name}
                  </TabsTrigger>
                ))}
              </TabsList>
              {preview.sheets.map((sheet) => (
                <TabsContent key={sheet.name} value={sheet.name} className="mt-0">
                  <DataTable rows={sheet.rows} filter={filter} />
                </TabsContent>
              ))}
            </Tabs>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function DataTable({ rows, filter }: { rows: string[][]; filter: string }) {
  const q = filter.trim().toLowerCase()
  const visible = q
    ? rows.filter((row) => row.join(' ').toLowerCase().includes(q))
    : rows
  const colCount = Math.max(1, ...visible.map((r) => r.length))

  if (!visible.length) {
    return (
      <p className="text-sm text-muted-foreground">No rows match your filter.</p>
    )
  }

  return (
    <div className="overflow-x-auto rounded-md border border-border">
      <table className="w-full min-w-max border-collapse text-xs">
        <tbody>
          {visible.map((row, ri) => (
            <tr
              key={ri}
              className={ri === 0 ? 'bg-muted/50 font-medium' : 'border-t border-border/60'}
            >
              {Array.from({ length: colCount }, (_, ci) => (
                <td
                  key={ci}
                  className="max-w-xs px-2 py-1.5 align-top whitespace-pre-wrap break-words"
                >
                  {row[ci] ?? ''}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}