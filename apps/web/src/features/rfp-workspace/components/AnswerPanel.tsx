import { useEffect, useMemo, useState } from 'react'
import { useAssistant } from '@/context/assistant-context'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/context/auth-context'
import { useStudioSession } from '@/context/studio-session-context'
import {
  createSmeAsk,
  draftRequirementWithAi,
  patchRequirement,
} from '@/features/rfp-workspace/api/rfp-workspace-api'
import {
  fetchPeople,
  suggestOwners,
  type TeamPerson,
} from '@/lib/studio/settings-api'
import { formatKnowledgeUsedToast } from '@/features/rfp-workspace/lib/format-knowledge-used'
import { requirementPreviewLine } from '@/features/rfp-workspace/lib/format-requirement-text'
import {
  AnswerExportPreview,
  KnowledgeUsedHint,
  KnowledgeUsedList,
  QuestionCard,
  StatusBadge,
} from '@/features/rfp-workspace/components/answer-workspace-ui'
import type { KnowledgeSourceUsed } from '@/lib/workspace/rfp-types'
import type { WorkspaceRequirement } from '@/lib/workspace/rfp-types'
import {
  canBulkApprove,
  findNextUnapprovedId,
} from '@/features/rfp-workspace/lib/approve-requirements.util'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

const COMPLIANCE_OPTIONS = [
  'Fully Compliant',
  'Partially Compliant',
  'Customisation',
  'Third-party',
  'Roadmap',
  'Not Compliant',
  'Needs input',
] as const

type AnswerPanelProps = {
  rfpId: string
  requirements: WorkspaceRequirement[]
  focusRequirementId?: string
  onUpdated: () => void
}

export function AnswerPanel({
  rfpId,
  requirements,
  focusRequirementId,
  onUpdated,
}: AnswerPanelProps) {
  const { setSelectedRequirementId } = useAssistant()
  const { getAccessToken } = useAuth()
  const { can } = useStudioSession()
  const sorted = [...requirements].sort((a, b) => (a.n ?? 0) - (b.n ?? 0))
  const [selectedId, setSelectedId] = useState(sorted[0]?.id ?? '')
  const [query, setQuery] = useState('')
  const [approveAllOpen, setApproveAllOpen] = useState(false)
  const [approveAllBusy, setApproveAllBusy] = useState(false)
  const selected = sorted.find((r) => r.id === selectedId) ?? sorted[0]

  useEffect(() => {
    setSelectedRequirementId(selected?.id)
    return () => setSelectedRequirementId(undefined)
  }, [selected?.id, setSelectedRequirementId])

  useEffect(() => {
    if (!focusRequirementId) return
    if (sorted.some((r) => r.id === focusRequirementId)) {
      setSelectedId(focusRequirementId)
    }
  }, [focusRequirementId, sorted])

  const approved = sorted.filter((r) => r.status === 'approved').length
  const bulkApproveTargets = sorted.filter(canBulkApprove)

  async function runApproveAll() {
    if (!bulkApproveTargets.length) {
      toast.info('Nothing to approve — fill answers or leave Needs input as-is')
      return
    }
    setApproveAllBusy(true)
    let done = 0
    try {
      for (const req of bulkApproveTargets) {
        await patchRequirement(
          rfpId,
          req.id,
          {
            answer: req.answer ?? '',
            compliance: req.compliance ?? 'Fully Compliant',
            status: 'approved',
          },
          getAccessToken(),
        )
        done += 1
      }
      toast.success(`Approved ${done} answer${done === 1 ? '' : 's'} (skipped Needs input)`)
      setApproveAllOpen(false)
      onUpdated()
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : `Stopped after ${done} approvals`,
      )
      if (done > 0) onUpdated()
    } finally {
      setApproveAllBusy(false)
    }
  }

  function advanceAfterApprove(currentId: string) {
    const nextId = findNextUnapprovedId(sorted, currentId)
    if (nextId) setSelectedId(nextId)
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return sorted
    return sorted.filter(
      (r) =>
        `${r.ref} ${r.section} ${r.text} ${r.answer}`.toLowerCase().includes(q),
    )
  }, [query, sorted])

  if (!selected) {
    return <p className="text-sm text-muted-foreground">No requirements yet.</p>
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-foreground">
            {approved} of {sorted.length} approved
          </p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-[width]"
              style={{
                width: sorted.length ? `${(approved / sorted.length) * 100}%` : '0%',
              }}
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {can('answer.approve') ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!bulkApproveTargets.length || approveAllBusy}
              onClick={() => setApproveAllOpen(true)}
            >
              Approve all ({bulkApproveTargets.length})
            </Button>
          ) : null}
          <Input
            placeholder="Search questions…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="max-w-xs"
          />
        </div>
      </div>

      <Dialog open={approveAllOpen} onOpenChange={setApproveAllOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve {bulkApproveTargets.length} answers?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            AI-generated and edited answers can be inaccurate. You are responsible for
            reviewing each response before submission. Items marked{' '}
            <span className="font-medium text-foreground">Needs input</span> or without an
            answer will not be approved.
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={approveAllBusy}
              onClick={() => setApproveAllOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={approveAllBusy}
              onClick={() => void runApproveAll()}
            >
              {approveAllBusy ? 'Approving…' : 'Approve all'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
        <ul
          className="max-h-[40rem] space-y-1 overflow-y-auto rounded-xl border border-border bg-card p-1.5 shadow-sm"
          data-tour="qlist"
        >
          {filtered.map((req) => (
            <li key={req.id}>
              <button
                type="button"
                className={cn(
                  'w-full rounded-lg border border-transparent px-2.5 py-2.5 text-left transition-colors hover:bg-muted/40',
                  req.id === selected.id &&
                    'border-primary/40 bg-primary/8 shadow-sm ring-1 ring-primary/15',
                )}
                onClick={() => setSelectedId(req.id)}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">
                    {req.ref || `#${req.n ?? ''}`}
                  </span>
                  <StatusDot status={req.status} />
                </div>
                {req.section ? (
                  <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {req.section}
                  </p>
                ) : null}
                <p className="mt-1 line-clamp-2 text-xs font-medium leading-snug text-foreground">
                  {requirementPreviewLine(req.text ?? '', 100)}
                </p>
                {req.answer?.trim() ? (
                  <p className="mt-1.5 line-clamp-2 border-t border-border/50 pt-1.5 text-[11px] leading-snug text-muted-foreground">
                    {requirementPreviewLine(req.answer, 90)}
                  </p>
                ) : null}
              </button>
            </li>
          ))}
          {!filtered.length ? (
            <li className="px-2 py-6 text-center text-xs text-muted-foreground">No match</li>
          ) : null}
        </ul>

        <RequirementEditor
          key={selected.id}
          rfpId={rfpId}
          requirement={selected}
          onSaved={onUpdated}
          onApproved={() => advanceAfterApprove(selected.id)}
        />
      </div>
    </div>
  )
}

function StatusDot({ status }: { status?: string }) {
  const approved = status === 'approved'
  return (
    <span
      className={cn(
        'mt-0.5 h-2 w-2 shrink-0 rounded-full',
        approved ? 'bg-emerald-500' : status === 'draft' ? 'bg-amber-500' : 'bg-muted-foreground/40',
      )}
      title={status ?? 'new'}
    />
  )
}

function RequirementEditor({
  rfpId,
  requirement,
  onSaved,
  onApproved,
}: {
  rfpId: string
  requirement: WorkspaceRequirement
  onSaved: () => void
  onApproved: () => void
}) {
  const { getAccessToken } = useAuth()
  const { can } = useStudioSession()
  const [answer, setAnswer] = useState(requirement.answer ?? '')
  const initialCompliance = () => {
    const c = requirement.compliance
    if (c && COMPLIANCE_OPTIONS.includes(c as (typeof COMPLIANCE_OPTIONS)[number])) {
      return c
    }
    return requirement.answer?.trim() ? 'Fully Compliant' : 'Needs input'
  }
  const [compliance, setCompliance] = useState(initialCompliance)
  const [sourcesUsed, setSourcesUsed] = useState<KnowledgeSourceUsed[]>(
    requirement.sourcesUsed ?? [],
  )

  useEffect(() => {
    setAnswer(requirement.answer ?? '')
    const c = requirement.compliance
    setCompliance(
      c && COMPLIANCE_OPTIONS.includes(c as (typeof COMPLIANCE_OPTIONS)[number])
        ? c
        : requirement.answer?.trim()
          ? 'Fully Compliant'
          : 'Needs input',
    )
    setSourcesUsed(requirement.sourcesUsed ?? [])
  }, [requirement])
  const [saving, setSaving] = useState(false)
  const [smeQuery, setSmeQuery] = useState('')
  const [people, setPeople] = useState<TeamPerson[]>([])
  const [smeOptions, setSmeOptions] = useState<TeamPerson[]>([])

  useEffect(() => {
    void fetchPeople(getAccessToken())
      .then(setPeople)
      .catch(() => setPeople([]))
  }, [getAccessToken])

  const canEditAnswer =
    can('answer.edit') || Boolean(requirement.askId)
  const canDraft = can('answer.draft') || Boolean(requirement.askId)

  async function save(status: 'draft' | 'approved') {
    setSaving(true)
    try {
      await patchRequirement(
        rfpId,
        requirement.id,
        { answer, compliance, status },
        getAccessToken(),
      )
      toast.success(status === 'approved' ? 'Approved' : 'Draft saved')
      if (status === 'approved') onApproved()
      onSaved()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  async function runAiDraft() {
    setSaving(true)
    try {
      const drafted = await draftRequirementWithAi(rfpId, requirement.id, getAccessToken())
      setAnswer(drafted.answer ?? '')
      setCompliance(drafted.compliance ?? 'Needs input')
      setSourcesUsed(drafted.sourcesUsed ?? [])
      if (!drafted.answer?.trim()) {
        toast.info('No Knowledge hub match — left empty (Needs input)')
      } else {
        const cite = formatKnowledgeUsedToast(drafted.sourcesUsed ?? [])
        toast.success(
          cite
            ? `Answer drafted — ${cite}`
            : 'Answer drafted — review before approving',
          { duration: 8000 },
        )
      }
      onSaved()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'AI draft failed')
    } finally {
      setSaving(false)
    }
  }

  async function searchSmes() {
    const needle = smeQuery.trim().toLowerCase()
    const filtered = people.filter(
      (p) =>
        !needle ||
        p.name.toLowerCase().includes(needle) ||
        p.email.toLowerCase().includes(needle) ||
        (p.module ?? '').toLowerCase().includes(needle),
    )
    setSmeOptions(filtered.slice(0, 12))
  }

  async function runSuggestOwners() {
    try {
      const hay = `${requirement.section ?? ''} ${requirement.text ?? ''}`
      const rows = await suggestOwners(getAccessToken(), hay)
      setSmeOptions(rows.length ? rows : people.slice(0, 8))
      if (!rows.length) toast.info('No module match — showing roster')
    } catch {
      setSmeOptions(people.slice(0, 8))
    }
  }

  async function assignSme(personId: string) {
    try {
      await createSmeAsk(
        {
          rfpId,
          requirementId: requirement.id,
          personId,
          note: `SME input requested for ${requirement.ref ?? requirement.id}`,
        },
        getAccessToken(),
      )
      toast.success('Module owner asked')
      onSaved()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not create ask')
    }
  }

  return (
    <div className="space-y-4" data-tour="editor">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={requirement.status} />
        {requirement.confidence ? (
          <Badge variant="outline" className="text-[10px] font-normal">
            Confidence: {requirement.confidence}
          </Badge>
        ) : null}
        <KnowledgeUsedHint sources={sourcesUsed} />
        {requirement.askId ? <Badge variant="secondary">SME ask open</Badge> : null}
      </div>

      <QuestionCard requirement={requirement} />

      <div className="grid gap-4 xl:grid-cols-2 xl:items-stretch">
        <AnswerExportPreview
          requirement={requirement}
          answer={answer}
          compliance={compliance}
        />
        <section className="flex flex-col rounded-xl border border-border bg-card p-4 shadow-sm">
          <KnowledgeUsedList sources={sourcesUsed} />
          <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Edit answer
          </label>
          <Textarea
            className="mt-2 min-h-[14rem] flex-1 resize-y border-border/80 bg-background font-normal text-[0.9375rem] leading-7"
            value={answer}
            disabled={!canEditAnswer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Write a clear, buyer-ready response. Line breaks are preserved in export."
          />
          <div className="mt-3">
            <label className="text-xs font-medium text-muted-foreground">Compliance</label>
            <Select value={compliance} onValueChange={setCompliance} disabled={!canEditAnswer}>
              <SelectTrigger className="mt-1 cursor-pointer">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {COMPLIANCE_OPTIONS.map((opt) => (
                  <SelectItem key={opt} value={opt} className="cursor-pointer">
                    {opt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </section>
      </div>

      <div className="flex flex-wrap gap-2 rounded-xl border border-border bg-muted/15 px-4 py-3">
        {canDraft ? (
          <Button
            type="button"
            variant="outline"
            data-tour="draft"
            disabled={saving}
            onClick={() => void runAiDraft()}
          >
            Answer with AI
          </Button>
        ) : null}
        {canEditAnswer ? (
          <Button
            type="button"
            variant="secondary"
            disabled={saving}
            onClick={() => void save('draft')}
          >
            Save draft
          </Button>
        ) : null}
        {can('answer.approve') ? (
          <Button type="button" disabled={saving} onClick={() => void save('approved')}>
            Approve
          </Button>
        ) : null}
      </div>
      {can('assign') ? (
        <div className="rounded-md border border-dashed border-border p-3">
          <p className="text-xs font-medium">Ask a module owner</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Input
              placeholder="Search people by name, email or module"
              value={smeQuery}
              onChange={(e) => setSmeQuery(e.target.value)}
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => void searchSmes()}
            >
              Search
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void runSuggestOwners()}
            >
              Suggest owners
            </Button>
          </div>
          <ul className="mt-2 space-y-1">
            {smeOptions.map((row) => (
              <li key={row.id}>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => void assignSme(row.id)}
                >
                  {row.name}
                  {row.module ? (
                    <span className="ml-2 text-muted-foreground">· {row.module}</span>
                  ) : null}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}