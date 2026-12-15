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
import {
  requirementPreviewLine,
  splitRequirementBlocks,
} from '@/features/rfp-workspace/lib/format-requirement-text'
import type { WorkspaceRequirement } from '@/lib/workspace/rfp-types'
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
  onUpdated: () => void
}

export function AnswerPanel({ rfpId, requirements, onUpdated }: AnswerPanelProps) {
  const { setSelectedRequirementId } = useAssistant()
  const sorted = [...requirements].sort((a, b) => (a.n ?? 0) - (b.n ?? 0))
  const [selectedId, setSelectedId] = useState(sorted[0]?.id ?? '')
  const [query, setQuery] = useState('')
  const selected = sorted.find((r) => r.id === selectedId) ?? sorted[0]

  useEffect(() => {
    setSelectedRequirementId(selected?.id)
    return () => setSelectedRequirementId(undefined)
  }, [selected?.id, setSelectedRequirementId])

  const approved = sorted.filter((r) => r.status === 'approved').length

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
        <Input
          placeholder="Search questions…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="max-w-xs"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]">
        <ul
          className="max-h-[36rem] space-y-1 overflow-y-auto rounded-lg border border-border bg-card p-1.5"
          data-tour="qlist"
        >
          {filtered.map((req) => (
            <li key={req.id}>
              <button
                type="button"
                className={cn(
                  'w-full rounded-md border border-transparent px-2.5 py-2.5 text-left transition-colors hover:bg-muted/50',
                  req.id === selected.id && 'border-primary/30 bg-primary/5',
                )}
                onClick={() => setSelectedId(req.id)}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="shrink-0 text-xs font-semibold text-foreground">
                    {req.ref || `#${req.n ?? ''}`}
                  </span>
                  <StatusDot status={req.status} />
                </div>
                {req.section ? (
                  <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    {req.section}
                  </p>
                ) : null}
                <p className="mt-1 line-clamp-3 text-xs leading-snug text-muted-foreground">
                  {requirementPreviewLine(req.text ?? '', 180)}
                </p>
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

function RequirementReader({ requirement }: { requirement: WorkspaceRequirement }) {
  const blocks = splitRequirementBlocks(requirement.text ?? '')

  return (
    <div className="rounded-lg border border-border bg-muted/25">
      <div className="flex flex-wrap items-center gap-2 border-b border-border/80 px-4 py-2.5">
        <span className="text-sm font-semibold text-foreground">
          {requirement.ref || requirement.id}
        </span>
        {requirement.mandatory ? (
          <Badge variant="secondary" className="text-[10px] uppercase">
            Mandatory
          </Badge>
        ) : null}
        {requirement.section ? (
          <span className="text-xs text-muted-foreground">{requirement.section}</span>
        ) : null}
        {requirement.sheet ? (
          <span className="text-xs text-muted-foreground">· {requirement.sheet}</span>
        ) : null}
      </div>
      <div className="sidebar-nav-scroll max-h-[min(22rem,45vh)] overflow-y-auto px-4 py-3">
        {blocks.length > 1 ? (
          <ol className="list-decimal space-y-3 pl-4 text-sm leading-relaxed text-foreground">
            {blocks.map((block) => (
              <li key={block.slice(0, 48)} className="whitespace-pre-wrap">
                {block}
              </li>
            ))}
          </ol>
        ) : (
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
            {requirement.text}
          </p>
        )}
      </div>
    </div>
  )
}

function RequirementEditor({
  rfpId,
  requirement,
  onSaved,
}: {
  rfpId: string
  requirement: WorkspaceRequirement
  onSaved: () => void
}) {
  const { getAccessToken } = useAuth()
  const { can } = useStudioSession()
  const [answer, setAnswer] = useState(requirement.answer ?? '')
  const [compliance, setCompliance] = useState(
    requirement.compliance && COMPLIANCE_OPTIONS.includes(requirement.compliance as (typeof COMPLIANCE_OPTIONS)[number])
      ? requirement.compliance
      : 'Fully Compliant',
  )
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
      setAnswer(drafted.answer)
      setCompliance(drafted.compliance)
      toast.success('AI draft applied — review before approving')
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
      <RequirementReader requirement={requirement} />

      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline">{requirement.status ?? 'new'}</Badge>
        {requirement.askId ? <Badge variant="secondary">SME ask open</Badge> : null}
      </div>

      <div>
        <label className="text-xs font-medium">Your answer</label>
        <Textarea
          className="mt-1 min-h-36 text-sm leading-relaxed"
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder="Draft your response to the buyer…"
        />
      </div>
      <div>
        <label className="text-xs font-medium">Compliance</label>
        <Select value={compliance} onValueChange={setCompliance}>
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
      <div className="flex flex-wrap gap-2">
        {canDraft ? (
          <Button
            type="button"
            variant="outline"
            data-tour="draft"
            disabled={saving}
            onClick={() => void runAiDraft()}
          >
            Draft with AI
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