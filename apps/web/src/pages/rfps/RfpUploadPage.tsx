import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import { Link, useNavigate } from 'react-router'
import { Sparkles } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { AddCategoryDialog } from '@/components/rfps/AddCategoryDialog'
import { RfpPackageDropzone } from '@/components/rfps/RfpPackageDropzone'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { DatePicker } from '@/components/ui/date-picker'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/context/auth-context'
import { useApiQuery } from '@/hooks/use-api-query'
import { apiUpload } from '@/lib/api-upload'
import type { ApiError } from '@/lib/api-client'
import { getErrorMessage } from '@/lib/api-error'
import { titleFromFileName } from '@/lib/upload-file-name'

type CategoryRow = {
  id: string
  name: string
  slug: string
  isActive: boolean
}

type CreatedRfp = { id: string; title: string }

type IntakeExtract = {
  title?: string
  clientName?: string
  dueDate?: string
  estimatedValue?: number
  summary?: string
  category?: {
    categoryId?: string
    slug?: string
    name?: string
    confidence?: number
  }
  textLength?: number
}

type AiPublic = { configured: boolean; provider: string }

export function RfpUploadPage() {
  const navigate = useNavigate()
  const { getAccessToken } = useAuth()
  const [title, setTitle] = useState('')
  const [clientName, setClientName] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [estimatedValue, setEstimatedValue] = useState('')
  const [intakeNotes, setIntakeNotes] = useState('')
  const [packageFiles, setPackageFiles] = useState<File[]>([])
  const [extracting, setExtracting] = useState(false)
  const [extractSummary, setExtractSummary] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [addCategoryOpen, setAddCategoryOpen] = useState(false)
  const extractGen = useRef(0)

  const { data: categories, isLoading: categoriesLoading } = useApiQuery<
    CategoryRow[]
  >(['categories', 'overview'], '/categories/overview')

  const { data: aiConfig } = useApiQuery<AiPublic>(
    ['users', 'me', 'ai'],
    '/users/me/ai',
  )

  const activeCategories = categories?.filter((c) => c.isActive) ?? []

  const handlePackageFilesChange = useCallback((next: File[]) => {
    setPackageFiles(next)
    const primary = next[0]
    if (primary) {
      setTitle((t) => (t.trim() ? t : titleFromFileName(primary.name)))
    }
  }, [])

  const runExtract = useCallback(
    async (files: File[]) => {
      if (!files.length) {
        setExtractSummary(null)
        return
      }
      const generation = ++extractGen.current
      setExtracting(true)
      try {
        const form = new FormData()
        files.forEach((f) => form.append('files', f))
        const result = await apiUpload<IntakeExtract>(
          '/rfps/intake/extract',
          form,
          getAccessToken(),
        )
        if (generation !== extractGen.current) return
        if (result.title) {
          const fileTitle = files[0] ? titleFromFileName(files[0].name) : ''
          setTitle((t) => {
            const current = t.trim()
            if (!current || current === fileTitle) return result.title!
            return t
          })
        }
        if (result.clientName) setClientName((c) => c || result.clientName!)
        if (result.dueDate) setDueDate((d) => d || result.dueDate!)
        if (result.estimatedValue != null) {
          setEstimatedValue((v) => v || String(result.estimatedValue))
        }
        if (result.category?.categoryId) {
          setCategoryId((id) => id || result.category!.categoryId!)
        }
        setExtractSummary(result.summary ?? null)
        if (result.category?.name && result.category.confidence) {
          toast.success(
            `Suggested category: ${result.category.name} (${Math.round((result.category.confidence ?? 0) * 100)}% confidence)`,
          )
        }
      } catch (err) {
        if (generation === extractGen.current) {
          toast.error(getErrorMessage(err))
        }
      } finally {
        if (generation === extractGen.current) setExtracting(false)
      }
    },
    [getAccessToken],
  )

  useEffect(() => {
    if (!packageFiles.length) return
    const timer = window.setTimeout(() => void runExtract(packageFiles), 500)
    return () => window.clearTimeout(timer)
  }, [packageFiles, runExtract])

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (!categoryId) {
      toast.error('Select a category')
      return
    }
    if (!packageFiles.length) {
      toast.error('Attach at least one file')
      return
    }
    setSubmitting(true)
    try {
      const form = new FormData()
      form.set('title', title.trim())
      form.set('clientName', clientName.trim())
      form.set('categoryId', categoryId)
      if (dueDate) form.set('dueDate', new Date(dueDate).toISOString())
      if (estimatedValue.trim()) form.set('estimatedValue', estimatedValue.trim())
      if (intakeNotes.trim()) form.set('intakeNotes', intakeNotes.trim())
      packageFiles.forEach((file) => form.append('files', file))

      const created = await apiUpload<CreatedRfp>('/rfps', form, getAccessToken())
      toast.success('RFP uploaded — ingestion started')
      navigate(`/rfps/${created.id}`)
    } catch (error) {
      toast.error((error as ApiError).message ?? 'Upload failed. Try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Upload RFP"
        description="Start with your package files — we’ll help fill the details."
      />

      <Card className="overflow-hidden border-border/80 shadow-sm">
        <CardContent className="space-y-6 pt-6">
          <RfpPackageDropzone
            files={packageFiles}
            onFilesChange={handlePackageFilesChange}
            extracting={extracting}
            disabled={submitting}
          />

          {(extracting || extractSummary) && (
            <div className="rounded-lg border border-primary/20 bg-primary/5 px-4 py-3 text-sm">
              <div className="mb-1 flex items-center gap-2 font-semibold text-primary">
                <Sparkles className="h-4 w-4" strokeWidth={2.25} aria-hidden />
                AI intake
              </div>
              {extracting ? (
                <p className="text-muted-foreground">Scanning uploaded files…</p>
              ) : (
                <p className="text-muted-foreground">{extractSummary}</p>
              )}
              {aiConfig && !aiConfig.configured && aiConfig.provider !== 'fake' ? (
                <p className="mt-2 text-xs">
                  <Link to="/settings/ai" className="font-medium text-primary hover:underline">
                    Add your API key
                  </Link>{' '}
                  for full extraction.
                </p>
              ) : null}
            </div>
          )}

          <form className="space-y-5 border-t border-border pt-6" onSubmit={onSubmit}>
            <Field label="Title" htmlFor="title">
              <Input
                id="title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Solicitation title"
              />
            </Field>

            <Field label="Client / agency" htmlFor="client">
              <Input
                id="client"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Issuing organization"
              />
            </Field>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-sm font-medium" htmlFor="category">
                  Category
                </label>
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  className="h-auto p-0 text-xs"
                  onClick={() => setAddCategoryOpen(true)}
                >
                  + Add category
                </Button>
              </div>
              {categoriesLoading ? (
                <Skeleton className="h-10 w-full" />
              ) : (
                <Select value={categoryId} onValueChange={setCategoryId} required>
                  <SelectTrigger id="category">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {activeCategories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {categoryId ? (
                <Badge variant="secondary" className="font-medium">
                  {activeCategories.find((c) => c.id === categoryId)?.name ?? 'Selected'}
                </Badge>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <DatePicker
                id="due"
                label="Due date (optional)"
                value={dueDate}
                onChange={setDueDate}
                placeholder="Pick due date"
              />
              <Field label="Est. value (optional)" htmlFor="value">
                <Input
                  id="value"
                  inputMode="decimal"
                  value={estimatedValue}
                  onChange={(e) => setEstimatedValue(e.target.value)}
                  placeholder="e.g. 250000"
                />
              </Field>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="notes">
                Additional comments
              </label>
              <Textarea
                id="notes"
                value={intakeNotes}
                onChange={(e) => setIntakeNotes(e.target.value)}
                placeholder="Context for reviewers — deadlines, contacts, special instructions…"
                rows={4}
              />
            </div>

            <Button type="submit" className="w-full sm:w-auto" disabled={submitting}>
              {submitting ? 'Uploading…' : 'Create RFP'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <AddCategoryDialog
        open={addCategoryOpen}
        onOpenChange={setAddCategoryOpen}
        onCreated={(id) => setCategoryId(id)}
      />
    </div>
  )
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string
  htmlFor: string
  children: ReactNode
}) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
    </div>
  )
}