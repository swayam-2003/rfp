import { useCallback, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/context/auth-context'
import {
  assessRfp,
  autoAfterGoStream,
  createRfpFromIngestStream,
  createSampleRfp,
  patchRfpHeader,
  type IngestParseResult,
} from '@/features/rfp-workspace/api/rfp-workspace-api'
import { IngestCreateProgressBar } from '@/features/rfp-workspace/components/IngestCreateProgressBar'
import type {
  IngestCreateJob,
  PostCreateMode,
} from '@/features/rfp-workspace/lib/ingest-create-progress'
import {
  INGEST_ACCEPT,
  uploadAndParseIngestFiles,
  type IngestUploadProgress,
} from '@/lib/upload/ingest-chunk-upload'
import { cn } from '@/lib/utils'
import {
  downloadDebugJson,
  parseIngestDebugJson,
} from '@/features/rfp-workspace/lib/ingest-debug-json'

const idleProgress: IngestUploadProgress = {
  phase: 'idle',
  filesTotal: 0,
  filesDone: 0,
  bytesTotal: 0,
  bytesUploaded: 0,
}

export function RfpIngestPanel() {
  const { getAccessToken } = useAuth()
  const navigate = useNavigate()
  const abortRef = useRef<AbortController | null>(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [createJob, setCreateJob] = useState<IngestCreateJob | null>(null)
  const [createMode, setCreateMode] = useState<PostCreateMode>('qualify')
  const [progress, setProgress] = useState<IngestUploadProgress>(idleProgress)
  const [preview, setPreview] = useState<IngestParseResult | null>(null)
  const [title, setTitle] = useState('')

  const uploading =
    busy && (progress.phase === 'uploading' || progress.phase === 'parsing')

  const cancelUpload = useCallback(() => {
    abortRef.current?.abort()
    setStatus('Cancelling…')
  }, [])

  const onFiles = useCallback(
    async (fileList: File[]) => {
      const files = [...fileList]
      if (!files.length) return
      abortRef.current = new AbortController()
      setBusy(true)
      setPreview(null)
      setStatus('Uploading…')
      setProgress({ ...idleProgress, phase: 'uploading', filesTotal: files.length })
      try {
        const parsed = await uploadAndParseIngestFiles(files, {
          token: getAccessToken(),
          signal: abortRef.current.signal,
          onProgress: setProgress,
        })
        setPreview(parsed)
        const card = parsed.card ?? {}
        setTitle(
          (typeof card.title === 'string' && card.title.trim()) ||
            parsed.fileName.replace(/\.[^.]+$/, '').split(',')[0]?.trim() ||
            'New RFP',
        )
        setStatus('')
        toast.success(
          `Parsed ${parsed.requirements.length} requirements from ${files.length} file(s)`,
        )
      } catch (error) {
        setStatus('')
        const msg = error instanceof Error ? error.message : 'Could not read files'
        if (msg !== 'Upload cancelled') toast.error(msg)
        else toast.info('Upload cancelled')
      } finally {
        setBusy(false)
        setProgress(idleProgress)
        abortRef.current = null
      }
    },
    [getAccessToken],
  )

  function buildCreatePayload() {
    const card = preview!.card ?? {}
    return {
      title: title || (card.title as string),
      buyer: card.buyer as string | undefined,
      tenderNo: card.tenderNo as string | undefined,
      dueDate: card.dueDate as string | undefined,
      summary: card.summary as string | undefined,
      segment: (card.segment as string | undefined) || (card.vertical as string | undefined),
      vertical: card.vertical as string | undefined,
      value: card.value as string | undefined,
      emd: card.emd as string | undefined,
      issueDate: card.issueDate as string | undefined,
      preBidDate: card.preBidDate as string | undefined,
      mode: card.mode as string | undefined,
      contact: card.contact as string | undefined,
      validity: card.validity as string | undefined,
      card: card as Record<string, unknown>,
      requirements: preview!.requirements,
      libraryPairs: preview!.libraryPairs ?? [],
      sourceFile: preview!.fileName,
    }
  }

  async function confirmCreate(mode: PostCreateMode) {
    if (!preview) return
    setBusy(true)
    setCreateMode(mode)
    const reqTotal = preview.requirements.length
    setCreateJob({
      phase: 'creating',
      done: 0,
      total: reqTotal,
      label: `Saving ${reqTotal} requirements…`,
    })
    setStatus('')
    try {
      const created = await createRfpFromIngestStream(
        buildCreatePayload(),
        getAccessToken(),
        (done, total) => {
          setCreateJob({
            phase: 'creating',
            done,
            total,
            label: `Saving requirements ${done}/${total}…`,
          })
        },
      )

      await patchRfpHeader(
        created.id,
        { stage: 'Qualify' },
        getAccessToken(),
      )

      if (mode === 'assess' || mode === 'draft') {
        setCreateJob({
          phase: 'assessing',
          done: 0,
          total: 1,
          label: 'Running Go / No-Go assessment…',
        })
        try {
          await assessRfp(created.id, getAccessToken())
        } catch {
          toast.error('RFP created, but assessment failed — run Assess on Qualify')
        }
      }

      if (mode === 'draft') {
        setCreateJob({
          phase: 'drafting',
          done: 0,
          total: reqTotal,
          drafted: 0,
          label: 'AI drafting answers…',
        })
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
          const drafted = await autoAfterGoStream(
            created.id,
            getAccessToken(),
            (p) => {
              setCreateJob({
                phase: 'drafting',
                done: p.done,
                total: p.total,
                drafted: p.drafted,
                label: '',
              })
            },
          )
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
      setCreateJob(null)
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

  const parsing = progress.phase === 'parsing'
  const pct = parsing
    ? null
    : progress.bytesTotal > 0
      ? Math.min(100, Math.round((progress.bytesUploaded / progress.bytesTotal) * 100))
      : 0

  return (
    <Card id="home-ingest">
      <CardHeader>
        <CardTitle className="text-base">New RFP</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div
          data-tour="drop"
          className={cn(
            'flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 px-4 py-10 text-center',
            uploading && 'opacity-80',
          )}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            if (uploading) return
            void onFiles([...e.dataTransfer.files])
          }}
        >
          <p className="text-sm font-medium">Drop one or more RFP files</p>
          <p className="mt-1 max-w-md text-xs text-muted-foreground">
            Excel, Word, PDF, CSV — uploaded in chunks with cancel support. Large
            compliance matrices and annexures are supported.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Button
              type="button"
              data-tour="new-rfp"
              disabled={busy}
              onClick={() => {
                const input = document.createElement('input')
                input.type = 'file'
                input.multiple = true
                input.accept = INGEST_ACCEPT
                input.onchange = () => {
                  const list = input.files ? [...input.files] : []
                  if (list.length) void onFiles(list)
                }
                input.click()
              }}
            >
              Choose files
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => void onSample()}
            >
              Try sample RFP
            </Button>
            {uploading ? (
              <Button type="button" variant="outline" onClick={cancelUpload}>
                Cancel upload
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => {
                  const input = document.createElement('input')
                  input.type = 'file'
                  input.accept = 'application/json,.json'
                  input.onchange = async () => {
                    const file = input.files?.[0]
                    if (!file) return
                    try {
                      const parsed = parseIngestDebugJson(await file.text())
                      setPreview(parsed)
                      setTitle(
                        parsed.card?.title?.trim() ||
                          parsed.fileName.replace(/\.[^.]+$/, '') ||
                          'Debug RFP',
                      )
                      toast.success(
                        `Loaded ${parsed.requirements.length} questions from JSON`,
                      )
                    } catch (error) {
                      toast.error(
                        error instanceof Error
                          ? error.message
                          : 'Invalid debug JSON',
                      )
                    }
                  }
                  input.click()
                }}
              >
                Load JSON
              </Button>
            )}
          </div>
          {uploading ? (
            <div className="mt-4 w-full max-w-md space-y-2">
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className={
                    parsing
                      ? 'h-full w-full animate-pulse rounded-full bg-primary/70'
                      : 'h-full rounded-full bg-primary transition-[width]'
                  }
                  style={parsing ? undefined : { width: `${pct}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                {parsing
                  ? 'Parsing requirements with AI… large PDFs can take several minutes. Leave this tab open.'
                  : progress.currentFileName
                    ? `Uploading ${progress.currentFileName} · ${progress.filesDone + 1}/${progress.filesTotal} files · ${pct}%`
                    : `Uploading… · ${pct}%`}
              </p>
            </div>
          ) : status ? (
            <p className="mt-3 text-xs font-medium text-primary">{status}</p>
          ) : null}
        </div>

        {preview ? (
          <div className="space-y-3 rounded-md border border-border p-3">
            <p className="text-sm">
              <span className="font-medium">{preview.requirements.length}</span>{' '}
              technical requirements from{' '}
              <span className="font-medium">{preview.fileName}</span>
              {preview.card?.buyer ? (
                <span className="text-muted-foreground"> · {preview.card.buyer}</span>
              ) : null}
            </p>
            {preview.extraction &&
            typeof preview.extraction === 'object' &&
            'extraction_summary' in preview.extraction ? (
              <p className="text-xs text-muted-foreground">
                Structured extraction:{' '}
                {String(
                  (preview.extraction as { extraction_summary?: { valid_workspace_rows?: number } })
                    .extraction_summary?.valid_workspace_rows ?? '—',
                )}{' '}
                workspace rows
                {Array.isArray(
                  (preview.extraction as { identified_domains?: string[] }).identified_domains,
                ) &&
                (preview.extraction as { identified_domains: string[] }).identified_domains
                  .length > 0
                  ? ` · ${(preview.extraction as { identified_domains: string[] }).identified_domains.slice(0, 4).join(', ')}`
                  : null}
              </p>
            ) : null}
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
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() =>
                  downloadDebugJson(
                    `${(title || 'rfp').slice(0, 40)}-questions.json`,
                    preview,
                  )
                }
              >
                Debug JSON
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={busy}
                onClick={() => setPreview(null)}
              >
                Clear
              </Button>
            </div>
            {createJob && busy ? (
              <IngestCreateProgressBar mode={createMode} job={createJob} />
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}