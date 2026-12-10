import { useEffect, useState } from 'react'
import { FileText, Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { fetchDocumentBlob } from '@/lib/document-file'
import { formatBytes, mimeLabel } from '@/lib/format-bytes'

type DocMeta = {
  id: string
  title: string
  mimeType: string
  sizeBytes: number
}

type DocumentPreviewDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  document: DocMeta | null
  token: string | null
}

function isPdf(mime: string) {
  return mime === 'application/pdf' || mime.endsWith('/pdf')
}

function isImage(mime: string) {
  return mime.startsWith('image/')
}

function isTextLike(mime: string, name: string) {
  if (mime.startsWith('text/')) return true
  const lower = name.toLowerCase()
  return lower.endsWith('.txt') || lower.endsWith('.md') || lower.endsWith('.csv')
}

export function DocumentPreviewDialog({
  open,
  onOpenChange,
  document,
  token,
}: DocumentPreviewDialogProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null)
  const [textPreview, setTextPreview] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open || !document) {
      setObjectUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        return null
      })
      setTextPreview(null)
      setError(null)
      return
    }

    let cancelled = false
    setLoading(true)
    setError(null)
    setTextPreview(null)
    setObjectUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return null
    })

    void fetchDocumentBlob(document.id, token, 'content')
      .then(async (blob) => {
        if (cancelled) return
        if (isTextLike(document.mimeType, document.title)) {
          const text = await blob.text()
          const clipped = text.length > 48_000 ? `${text.slice(0, 48_000)}\n…` : text
          setTextPreview(clipped)
        } else if (isPdf(document.mimeType) || isImage(document.mimeType)) {
          setObjectUrl(URL.createObjectURL(blob))
        } else {
          setError('Preview is not available for this file type. Download to open it.')
        }
      })
      .catch(() => {
        if (!cancelled) setError('Could not load preview.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [open, document, token])

  useEffect(
    () => () => {
      setObjectUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        return null
      })
    },
    [],
  )

  const title = document?.title ?? 'Preview'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[min(90vh,52rem)] max-w-4xl flex-col gap-4 overflow-hidden p-0 sm:rounded-xl">
        <DialogHeader className="space-y-0 border-b border-border px-6 py-4 text-left">
          <DialogTitle className="truncate pr-8 text-base font-semibold">{title}</DialogTitle>
          {document ? (
            <p className="text-xs font-medium text-muted-foreground">
              {mimeLabel(document.mimeType)} · {formatBytes(document.sizeBytes)}
            </p>
          ) : null}
        </DialogHeader>
        <div className="min-h-[16rem] flex-1 overflow-auto bg-muted/20 px-6 pb-6">
          {loading ? (
            <div className="flex h-48 items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
              Loading preview…
            </div>
          ) : error ? (
            <div className="flex h-48 flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
              <FileText className="h-10 w-10 opacity-40" aria-hidden />
              {error}
            </div>
          ) : textPreview != null ? (
            <pre className="whitespace-pre-wrap rounded-lg border bg-card p-4 text-xs leading-relaxed text-foreground">
              {textPreview}
            </pre>
          ) : objectUrl && document && isImage(document.mimeType) ? (
            <img
              src={objectUrl}
              alt=""
              className="mx-auto max-h-[min(70vh,40rem)] w-auto max-w-full rounded-lg border bg-card object-contain"
            />
          ) : objectUrl && document && isPdf(document.mimeType) ? (
            <iframe
              title={title}
              src={objectUrl}
              className="h-[min(70vh,40rem)] w-full rounded-lg border bg-card"
            />
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  )
}