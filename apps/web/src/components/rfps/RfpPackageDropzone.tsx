import { useCallback, useRef, useState } from 'react'
import { FileStack, Loader2, Upload, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { formatBytes } from '@/lib/format-bytes'

export type RfpPackageDropzoneProps = {
  files: File[]
  onFilesChange: (files: File[]) => void
  extracting?: boolean
  disabled?: boolean
}

function mergeFiles(existing: File[], incoming: File[]): File[] {
  const map = new Map<string, File>()
  for (const f of [...existing, ...incoming]) {
    map.set(`${f.name}-${f.size}-${f.lastModified}`, f)
  }
  return Array.from(map.values())
}

export function RfpPackageDropzone({
  files,
  onFilesChange,
  extracting,
  disabled,
}: RfpPackageDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)

  const pick = useCallback(
    (list: FileList | null) => {
      if (!list?.length) return
      onFilesChange(mergeFiles(files, Array.from(list)))
    },
    [files, onFilesChange],
  )

  return (
    <section className="space-y-3">
      <div>
        <p className="text-sm font-semibold">Package files</p>
        <p className="text-xs text-muted-foreground">
          Drop PDF, Word, or ZIP — we extract client, title, due date, and category when your AI
          key is set.
        </p>
      </div>
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragOver(false)
          if (!disabled) pick(e.dataTransfer.files)
        }}
        onClick={() => !disabled && inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            inputRef.current?.click()
          }
        }}
        className={cn(
          'relative cursor-pointer rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors',
          dragOver
            ? 'border-primary bg-primary/5'
            : 'border-border bg-muted/20 hover:border-primary/40 hover:bg-muted/40',
          disabled && 'pointer-events-none opacity-60',
        )}
      >
        <input
          ref={inputRef}
          type="file"
          className="sr-only"
          multiple
          accept=".pdf,.doc,.docx,.zip,.txt,.md,application/pdf"
          onChange={(e) => pick(e.target.files)}
        />
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-card shadow-sm ring-1 ring-border">
          {extracting ? (
            <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden />
          ) : (
            <Upload className="h-6 w-6 text-primary" strokeWidth={2.25} aria-hidden />
          )}
        </div>
        <p className="text-sm font-semibold text-foreground">
          {extracting ? 'Reading package…' : 'Add solicitation files'}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Drag & drop or click to browse · multiple files OK
        </p>
      </div>

      {files.length > 0 ? (
        <ul className="space-y-2 rounded-lg border border-border bg-card p-2">
          {files.map((file) => (
            <li
              key={`${file.name}-${file.size}-${file.lastModified}`}
              className="flex items-center gap-3 rounded-md px-2 py-2 text-sm hover:bg-muted/40"
            >
              <FileStack className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
              <span className="min-w-0 flex-1">
                <p className="truncate font-medium">{file.name}</p>
                <p className="text-xs text-muted-foreground">{formatBytes(file.size)}</p>
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0 cursor-pointer"
                title="Remove"
                disabled={disabled}
                onClick={(e) => {
                  e.stopPropagation()
                  onFilesChange(
                    files.filter((f) => f.lastModified !== file.lastModified || f.name !== file.name),
                  )
                }}
              >
                <X className="h-4 w-4" aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}