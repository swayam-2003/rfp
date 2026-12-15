import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/context/auth-context'
import {
  assessRfp,
  autoAfterGo,
  createRfpFromIngest,
  createSampleRfp,
  parseIngestFile,
  patchRfpHeader,
  type IngestParseResult,
} from '@/features/rfp-workspace/api/rfp-workspace-api'

type PostCreateMode = 'qualify' | 'assess' | 'draft'

export function RfpIngestPanel() {
  const { getAccessToken } = useAuth()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [preview, setPreview] = useState<IngestParseResult | null>(null)
  const [title, setTitle] = useState('')

  const onFile = useCallback(
    async (file: File) => {
      setBusy(true)
      setStatus('Scanning file with AI…')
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
        setStatus('')
        toast.success(
          `Parsed ${parsed.requirements.length} questions` +
            (answered || pairs
              ? ` · ${answered + pairs} Q&A for Answer library`
              : ' · ready to create'),
        )
      } catch (error) {
        setStatus('')
        toast.error(error instanceof Error ? error.message : 'Could not read file')
      } finally {
        setBusy(false)
      }
    },
    [getAccessToken],
  )

  async function confirmCreate(mode: PostCreateMode) {
    if (!preview) return
    setBusy(true)
    try {
      const card = preview.card ?? {}
      setStatus('Creating RFP…')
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

      if (mode === 'assess' || mode === 'draft') {
        setStatus('Scoring Go / No-Go with Knowledge hub…')
        try {
          const assessment = await assessRfp(created.id, getAccessToken())
          await patchRfpHeader(
            created.id,
            { assessment },
            getAccessToken(),
          )
        } catch {
          toast.error('RFP created, but assessment failed — run Assess on Qualify')
        }
      }

      if (mode === 'draft') {
        setStatus('Drafting answers from approved facts + library…')
        try {
          await patchRfpHeader(
            created.id,
            {
              goDecision: 'Go',
              goReason: 'Auto-draft after upload parse',
              stage: 'Drafting',
              decidedAt: Date.now(),
            },
            getAccessToken(),
          )
          const drafted = await autoAfterGo(created.id, getAccessToken())
          toast.success(
            `Created and drafted ${drafted.drafted}/${drafted.total} answers with AI`,
          )
          setPreview(null)
          navigate(`/rfps/${created.id}/workspace/answer`)
          return
        } catch {
          toast.error('Created RFP, but AI draft failed — open Answer and draft there')
          navigate(`/rfps/${created.id}/workspace/qualify`)
          return
        }
      }

      toast.success(
        mode === 'assess'
          ? 'RFP created and assessed — review Go / No-Go'
          : 'RFP created',
      )
      setPreview(null)
      navigate(`/rfps/${created.id}/workspace/qualify`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Create failed')
    } finally {
      setBusy(false)
      setStatus('')
    }
  }

  async function onSample() {
    setBusy(true)
    setStatus('Loading sample…')
    try {
      const created = await createSampleRfp(getAccessToken())
      toast.success('Sample RFP ready')
      navigate(`/rfps/${created.id}/workspace/qualify`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Sample failed')
    } finally {
      setBusy(false)
      setStatus('')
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
          <p className="mt-1 max-w-md text-xs text-muted-foreground">
            AI scans the file, extracts the RFP card and every question, then you
            can score Go/No-Go and draft from Approved facts + Answer library.
          </p>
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
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => void onSample()}
            >
              Try sample RFP
            </Button>
          </div>
          {status ? (
            <p className="mt-3 text-xs font-medium text-primary">{status}</p>
          ) : null}
        </div>

        {preview ? (
          <div className="space-y-3 rounded-md border border-border p-3">
            <p className="text-sm">
              <span className="font-medium">{preview.requirements.length}</span>{' '}
              requirements in{' '}
              <span className="font-medium">{preview.fileName}</span>
              {preview.card?.buyer ? (
                <span className="text-muted-foreground">
                  {' '}
                  · {preview.card.buyer}
                </span>
              ) : null}
            </p>
            <div>
              <label className="text-xs font-medium" htmlFor="rfp-title">
                Title
              </label>
              <Input
                id="rfp-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <ul className="max-h-32 space-y-1 overflow-y-auto text-xs text-muted-foreground">
              {(
                preview.previewRows ??
                preview.requirements.slice(0, 4).map((r) => r.text)
              ).map((line) => (
                <li key={line}>• {line.slice(0, 160)}</li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={busy || !title.trim()}
                onClick={() => void confirmCreate('qualify')}
              >
                Create RFP
              </Button>
              <Button
                type="button"
                disabled={busy || !title.trim()}
                onClick={() => void confirmCreate('assess')}
              >
                Create + Assess Go/No-Go
              </Button>
              <Button
                type="button"
                disabled={busy || !title.trim()}
                onClick={() => void confirmCreate('draft')}
              >
                Create, Assess & AI-draft answers
              </Button>
            </div>
            {status ? (
              <p className="text-xs font-medium text-primary">{status}</p>
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
