import { useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  Download,
  Eye,
  FileUp,
  Loader2,
  Pencil,
  Trash2,
} from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { DocumentPreviewDialog } from '@/components/documents/DocumentPreviewDialog'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { QueryErrorState } from '@/components/feedback/QueryErrorState'
import { Badge } from '@/components/ui/badge'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/context/auth-context'
import { useApiQuery } from '@/hooks/use-api-query'
import { apiRequest, type ApiError } from '@/lib/api-client'
import { getErrorMessage } from '@/lib/api-error'
import { apiUpload } from '@/lib/api-upload'
import { fetchDocumentBlob, triggerBlobDownload } from '@/lib/document-file'
import { formatBytes, mimeLabel } from '@/lib/format-bytes'

type SourceDocument = {
  id: string
  title: string
  mimeType: string
  sizeBytes: number
  status: string
  createdAt: string
}

export function DocumentsPage() {
  const inputRef = useRef<HTMLInputElement>(null)
  const replaceRef = useRef<HTMLInputElement>(null)
  const queryClient = useQueryClient()
  const { getAccessToken } = useAuth()
  const [uploading, setUploading] = useState(false)
  const [previewDoc, setPreviewDoc] = useState<SourceDocument | null>(null)
  const [renameDoc, setRenameDoc] = useState<SourceDocument | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [deleteDoc, setDeleteDoc] = useState<SourceDocument | null>(null)
  const [replaceId, setReplaceId] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const {
    data: documents,
    isLoading,
    isError,
    error,
    refetch,
  } = useApiQuery<SourceDocument[]>(['documents'], '/documents')

  async function uploadFiles(fileList: FileList | null) {
    if (!fileList?.length) return
    const files = Array.from(fileList)
    setUploading(true)
    let ok = 0
    try {
      for (const file of files) {
        const form = new FormData()
        form.append('file', file)
        await apiUpload<SourceDocument>('/documents', form, getAccessToken())
        ok += 1
      }
      await queryClient.invalidateQueries({ queryKey: ['documents'] })
      toast.success(ok === 1 ? 'File uploaded' : `${ok} files uploaded`)
    } catch (err) {
      toast.error(getErrorMessage(err))
      if (ok > 0) {
        await queryClient.invalidateQueries({ queryKey: ['documents'] })
      }
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  async function downloadDoc(doc: SourceDocument) {
    setBusyId(doc.id)
    try {
      const blob = await fetchDocumentBlob(doc.id, getAccessToken(), 'download')
      triggerBlobDownload(blob, doc.title)
    } catch {
      toast.error('Download failed')
    } finally {
      setBusyId(null)
    }
  }

  async function confirmRename() {
    if (!renameDoc) return
    const title = renameValue.trim()
    if (!title) {
      toast.error('Name is required')
      return
    }
    setBusyId(renameDoc.id)
    try {
      await apiRequest<SourceDocument>(`/documents/${renameDoc.id}`, {
        method: 'PATCH',
        body: { title },
        token: getAccessToken(),
      })
      await queryClient.invalidateQueries({ queryKey: ['documents'] })
      toast.success('Document renamed')
      setRenameDoc(null)
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setBusyId(null)
    }
  }

  async function confirmDelete() {
    if (!deleteDoc) return
    setBusyId(deleteDoc.id)
    try {
      await apiRequest(`/documents/${deleteDoc.id}`, {
        method: 'DELETE',
        token: getAccessToken(),
      })
      await queryClient.invalidateQueries({ queryKey: ['documents'] })
      toast.success('Document deleted')
      setDeleteDoc(null)
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setBusyId(null)
    }
  }

  async function replaceFile(fileList: FileList | null) {
    if (!replaceId || !fileList?.[0]) return
    const file = fileList[0]
    setUploading(true)
    try {
      const form = new FormData()
      form.append('file', file)
      await apiUpload<SourceDocument>(
        `/documents/${replaceId}/replace`,
        form,
        getAccessToken(),
      )
      await queryClient.invalidateQueries({ queryKey: ['documents'] })
      toast.success('File replaced')
    } catch (err) {
      toast.error(getErrorMessage(err as ApiError))
    } finally {
      setUploading(false)
      setReplaceId(null)
      if (replaceRef.current) replaceRef.current.value = ''
    }
  }

  function openRename(doc: SourceDocument) {
    setRenameDoc(doc)
    setRenameValue(doc.title)
  }

  return (
    <div className="mx-auto max-w-6xl">
      <input
        ref={inputRef}
        type="file"
        className="sr-only"
        accept=".pdf,.doc,.docx,.xls,.xlsx,.zip,.txt,.md,.csv,.png,.jpg,.jpeg,.webp,application/pdf,image/*,text/*"
        multiple
        onChange={(e) => void uploadFiles(e.target.files)}
      />
      <input
        ref={replaceRef}
        type="file"
        className="sr-only"
        accept=".pdf,.doc,.docx,.xls,.xlsx,.zip,.txt,.md,.csv,.png,.jpg,.jpeg,.webp,application/pdf,image/*,text/*"
        onChange={(e) => void replaceFile(e.target.files)}
      />

      <PageHeader
        title="Documents"
        description="Upload, preview, download, rename, or replace files in your org library."
        actions={
          <Button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
          >
            {uploading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
                Uploading…
              </>
            ) : (
              <>
                <FileUp className="mr-2 h-4 w-4" strokeWidth={2.25} aria-hidden />
                Upload file
              </>
            )}
          </Button>
        }
      />

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Size</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[1%] text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell colSpan={5}>
                    <Skeleton className="h-5 w-full" />
                  </TableCell>
                </TableRow>
              ))
            ) : isError ? (
              <TableRow>
                <TableCell colSpan={5} className="p-0">
                  <QueryErrorState
                    error={error}
                    title="Could not load documents"
                    onRetry={() => void refetch()}
                    className="m-2 border-0 bg-transparent"
                  />
                </TableCell>
              </TableRow>
            ) : !documents?.length ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="py-10 text-center text-muted-foreground"
                >
                  No documents yet. Upload a file to get started.
                </TableCell>
              </TableRow>
            ) : (
              documents.map((doc) => (
                <TableRow key={doc.id}>
                  <TableCell className="max-w-[14rem] font-medium">
                    <button
                      type="button"
                      className="cursor-pointer truncate text-left hover:text-primary hover:underline"
                      onClick={() => setPreviewDoc(doc)}
                    >
                      {doc.title}
                    </button>
                  </TableCell>
                  <TableCell>{mimeLabel(doc.mimeType)}</TableCell>
                  <TableCell className="tabular-nums">{formatBytes(doc.sizeBytes)}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="font-medium">
                      {doc.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-0.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 cursor-pointer"
                        title="Preview"
                        disabled={busyId === doc.id}
                        onClick={() => setPreviewDoc(doc)}
                      >
                        <Eye className="h-4 w-4" strokeWidth={2.25} />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 cursor-pointer"
                        title="Download"
                        disabled={busyId === doc.id}
                        onClick={() => void downloadDoc(doc)}
                      >
                        <Download className="h-4 w-4" strokeWidth={2.25} />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 cursor-pointer"
                        title="Rename"
                        disabled={busyId === doc.id}
                        onClick={() => openRename(doc)}
                      >
                        <Pencil className="h-4 w-4" strokeWidth={2.25} />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 cursor-pointer"
                        title="Replace file"
                        disabled={uploading}
                        onClick={() => {
                          setReplaceId(doc.id)
                          replaceRef.current?.click()
                        }}
                      >
                        <FileUp className="h-4 w-4" strokeWidth={2.25} />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 cursor-pointer text-destructive hover:text-destructive"
                        title="Delete"
                        disabled={busyId === doc.id}
                        onClick={() => setDeleteDoc(doc)}
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={2.25} />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <DocumentPreviewDialog
        open={Boolean(previewDoc)}
        onOpenChange={(open) => !open && setPreviewDoc(null)}
        document={previewDoc}
        token={getAccessToken()}
      />

      <Dialog open={Boolean(renameDoc)} onOpenChange={(o) => !o && setRenameDoc(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename document</DialogTitle>
          </DialogHeader>
          <Input
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            autoFocus
          />
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setRenameDoc(null)}>
              Cancel
            </Button>
            <Button type="button" onClick={() => void confirmRename()}>
              Save
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(deleteDoc)} onOpenChange={(o) => !o && setDeleteDoc(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete document?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{deleteDoc?.title}</span> will be
            permanently removed from storage.
          </p>
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setDeleteDoc(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => void confirmDelete()}
            >
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}