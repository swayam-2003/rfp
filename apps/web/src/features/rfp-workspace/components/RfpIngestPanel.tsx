import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/context/auth-context'
import {
  createRfpFromIngest,
  createSampleRfp,
  parseIngestFile,
  type IngestParseResult,
} from '@/features/rfp-workspace/api/rfp-workspace-api'

export function RfpIngestPanel() {
  const { getAccessToken } = useAuth()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState<IngestParseResult | null>(null)
  const [title, setTitle] = useState('')

  const onFile = useCallback(
    async (file: File) => {
      setBusy(true)
      try {
        const parsed = await parseIngestFile(file, getAccessToken())
        setPreview(parsed)
        setTitle(
          parsed.card?.title?.trim() ||
            parsed.fileName.replace(/\.[^.]+$/, ''),
        )
        const answered = parsed.requirements.filter(
          (r) => (r.answer ?? '').trim().length >= 12,
        ).length
        const pairs = parsed.libraryPairs?.length ?? 0
        toast.success(
          `Found ${parsed.requirements.length} questions` +
            (answered || pairs
              ? ` · ${answered + pairs} Q&A for Answer library`
              : ''),
        )
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Could not read file')
      } finally {
        setBusy(false)
      }
    },
    [getAccessToken],
  )

  async function confirmCreate() {
    if (!preview) return
    setBusy(true)
    try {
      const card = preview.card ?? {}
      const created = await createRfpFromIngest(
        {
          title: title || card.title,
          buyer: card.buyer,
          tenderNo: card.tenderNo,
          dueDate: card.dueDate,
          summary: card.summary,
          segment: card.segment,
          value: card.value,
          emd: card.emd,
          issueDate: card.issueDate,
          preBidDate: card.preBidDate,
          mode: card.mode,
          contact: card.contact,
          validity: card.validity,
          card,
          requirements: preview.requirements,
          libraryPairs: preview.libraryPairs ?? [],
          sourceFile: preview.fileName,
        },
        getAccessToken(),
      )
      toast.success('RFP created')
      setPreview(null)
      navigate(`/rfps/${created.id}/workspace/qualify`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Create failed')
    } finally {
      setBusy(false)
    }
  }

  async function onSample() {
    setBusy(true)
    try {
      const created = await createSampleRfp(getAccessToken())
      toast.success('Sample RFP ready')
      navigate(`/rfps/${created.id}/workspace/qualify`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Sample failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card id="home-ingest">
      <CardHeader>
        <CardTitle className="text-base">New RFP</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div
          data-tour="drop"
          className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 px-4 py-10 text-center"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            const file = e.dataTransfer.files[0]
            if (file) void onFile(file)
          }}
        >
          <p className="text-sm font-medium">Drop Excel, Word, PDF or CSV</p>
          <p className="mt-1 text-xs text-muted-foreground">Up to 200 MB</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Button
              type="button"
              data-tour="new-rfp"
              disabled={busy}
              onClick={() => {
                const input = document.createElement('input')
                input.type = 'file'
                input.accept = '.xlsx,.xls,.csv,.pdf,.docx,.doc,.txt'
                input.onchange = () => {
                  const file = input.files?.[0]
                  if (file) void onFile(file)
                }
                input.click()
              }}
            >
              Choose file
            </Button>
            <Button type="button" variant="secondary" disabled={busy} onClick={() => void onSample()}>
              Try sample RFP
            </Button>
          </div>
        </div>

        {preview ? (
          <div className="space-y-3 rounded-md border border-border p-3">
            <p className="text-sm">
              <span className="font-medium">{preview.requirements.length}</span> requirements in{' '}
              <span className="font-medium">{preview.fileName}</span>
            </p>
            <div>
              <label className="text-xs font-medium" htmlFor="rfp-title">
                Title
              </label>
              <Input id="rfp-title" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <ul className="max-h-32 space-y-1 overflow-y-auto text-xs text-muted-foreground">
              {(preview.previewRows ?? preview.requirements.slice(0, 4).map((r) => r.text)).map(
                (line) => (
                  <li key={line}>• {line.slice(0, 160)}</li>
                ),
              )}
            </ul>
            <Button type="button" disabled={busy || !title.trim()} onClick={() => void confirmCreate()}>
              Create RFP and continue
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}