import { useEffect, useMemo, useState } from 'react'
import { useLiveDocumentCollection } from '@/hooks/use-live-document-collection'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/context/auth-context'
import { useStudioSession } from '@/context/studio-session-context'
import {
  assessRfp,
  autoAfterGo,
  decideRegret,
  patchRfpHeader,
  suggestApproach,
} from '@/features/rfp-workspace/api/rfp-workspace-api'
import type { AssessmentResult, WorkspaceRfp } from '@/lib/workspace/rfp-types'
import { formatApproachPlan } from '@/lib/workspace/workspace-document'
import { cn } from '@/lib/utils'

const CARD_FIELDS: Array<{
  key: keyof WorkspaceRfp | string
  label: string
  type?: 'date' | 'text'
}> = [
  { key: 'buyer', label: 'Buyer' },
  { key: 'title', label: 'RFP title' },
  { key: 'tenderNo', label: 'Tender / RFP no.' },
  { key: 'segment', label: 'Segment' },
  { key: 'value', label: 'Estimated value' },
  { key: 'emd', label: 'EMD / bid security' },
  { key: 'issueDate', label: 'Issue date', type: 'date' },
  { key: 'preBidDate', label: 'Pre-bid query deadline', type: 'date' },
  { key: 'dueDate', label: 'Submission deadline', type: 'date' },
  { key: 'mode', label: 'Submission mode' },
  { key: 'contact', label: 'Buyer contact' },
  { key: 'validity', label: 'Bid validity' },
]

const DEFAULT_VERTICAL_OPTIONS = [
  'BFSI',
  'PSU',
  'Government',
  'Enterprise',
  'Healthcare',
  'Telecom',
  'Manufacturing',
  'Other',
]

const SOURCE_TYPES = [
  'Partner',
  'Vendor',
  'Sales team',
  'Customer',
  'Tender portal',
  'Other',
]

const DEAL_FIELDS: Array<{
  key: string
  label: string
  type?: 'sel'
  opts?: string[]
}> = [
  { key: 'sourceType', label: 'Received from', type: 'sel', opts: SOURCE_TYPES },
  { key: 'sourceName', label: 'Who exactly (name / organisation)' },
  { key: 'competitors', label: 'Known competitors' },
  { key: 'incumbent', label: 'Incumbent vendor' },
  { key: 'partner', label: 'Partner / SI involved' },
  {
    key: 'relationship',
    label: 'Relationship strength',
    type: 'sel',
    opts: ['New', 'Some contact', 'Strong'],
  },
  { key: 'budget', label: 'Budget signal' },
  { key: 'dealNotes', label: 'Anything else sales knows' },
]

type QualifyPanelProps = {
  rfpId: string
  rfp: WorkspaceRfp
  onUpdated: () => void
}

export function QualifyPanel({ rfpId, rfp, onUpdated }: QualifyPanelProps) {
  const { getAccessToken } = useAuth()
  const { can } = useStudioSession()
  const canManage = can('rfp.manage')
  const [card, setCard] = useState<Record<string, string>>({})
  const [deal, setDeal] = useState<Record<string, string>>({})
  const [goReason, setGoReason] = useState(rfp.goReason ?? '')
  const { data: configuredVerticals = [] } = useLiveDocumentCollection<{
    id: string
    name?: string
  }>('verticals')
  const verticalOptions = useMemo(() => {
    const names = new Set<string>(DEFAULT_VERTICAL_OPTIONS)
    for (const row of configuredVerticals) {
      if (row.name?.trim()) names.add(row.name.trim())
    }
    if (rfp.vertical?.trim()) names.add(rfp.vertical.trim())
    if (rfp.segment?.trim()) names.add(rfp.segment.trim())
    return [...names].sort((a, b) => a.localeCompare(b))
  }, [configuredVerticals, rfp.segment, rfp.vertical])
  const [vertical, setVertical] = useState(
    String(rfp.vertical ?? rfp.segment ?? ''),
  )
  const [complexity, setComplexity] = useState(
    String((rfp as { complexity?: string }).complexity ?? 'Standard'),
  )
  const [saving, setSaving] = useState(false)
  const [assessing, setAssessing] = useState(false)
  const [suggesting, setSuggesting] = useState(false)
  const [assessment, setAssessment] = useState<AssessmentResult | null>(
    rfp.assessment ?? null,
  )
  const [approach, setApproach] = useState(() => formatApproachPlan(rfp.approach))
  const [regretLetter, setRegretLetter] = useState(rfp.regretLetter ?? '')

  useEffect(() => {
    const next: Record<string, string> = {}
    for (const f of CARD_FIELDS) {
      next[f.key] = String((rfp as Record<string, unknown>)[f.key] ?? '')
    }
    setCard(next)
    const d = (rfp.deal ?? {}) as Record<string, string>
    const dealNext: Record<string, string> = {}
    for (const f of DEAL_FIELDS) {
      dealNext[f.key] = String(d[f.key] ?? '')
    }
    setDeal(dealNext)
    setGoReason(rfp.goReason ?? '')
    setAssessment(rfp.assessment ?? null)
    setApproach(formatApproachPlan(rfp.approach))
    setRegretLetter(rfp.regretLetter ?? '')
    setVertical(String(rfp.vertical ?? rfp.segment ?? ''))
  }, [rfp])

  async function persist(patch: Record<string, unknown>) {
    if (!canManage) return
    setSaving(true)
    try {
      await patchRfpHeader(rfpId, patch, getAccessToken())
      onUpdated()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  async function saveCardField(key: string, value: string) {
    setCard((c) => ({ ...c, [key]: value }))
    await persist({ [key]: value })
  }

  async function saveDealField(key: string, value: string) {
    const next = { ...deal, [key]: value }
    setDeal(next)
    await persist({ deal: next })
  }

  async function handleAssess() {
    setAssessing(true)
    try {
      const result = await assessRfp(rfpId, getAccessToken())
      setAssessment(result)
      onUpdated()
      toast.success('Assessment complete')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Assessment failed')
    } finally {
      setAssessing(false)
    }
  }

  async function handleSuggestApproach() {
    setSuggesting(true)
    try {
      const result = await suggestApproach(rfpId, getAccessToken())
      const text =
        result.approach ||
        [
          result.headline,
          ...(result.themes ?? []).map((t) => `• ${t}`),
          '',
          ...(result.steps ?? []).map((s, i) => `${i + 1}. ${s}`),
          '',
          ...(result.watch ?? []).map((w) => `Watch: ${w}`),
          result.emphasis ? `\nEmphasis: ${result.emphasis}` : '',
        ]
          .filter(Boolean)
          .join('\n')
      setApproach(text)
      onUpdated()
      toast.success('Approach suggested')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Suggestion failed')
    } finally {
      setSuggesting(false)
    }
  }

  async function decide(decision: 'Go' | 'Go with partner' | 'No-Go') {
    if (!goReason.trim()) {
      toast.error('Add a reason for the decision')
      return
    }
    try {
      await patchRfpHeader(
        rfpId,
        {
          goDecision: decision,
          goReason: goReason.trim(),
          stage: decision === 'No-Go' ? 'No Go' : 'Drafting',
          decidedAt: Date.now(),
        },
        getAccessToken(),
      )
      toast.success(`Marked ${decision}`)
      onUpdated()

      if (decision === 'No-Go') {
        try {
          const regret = await decideRegret(
            rfpId,
            getAccessToken(),
            goReason.trim(),
          )
          if (regret.letter) {
            setRegretLetter(regret.letter)
          }
        } catch {
          /* regret letter is optional */
        }
      } else {
        toast.info('Running post-Go automation…')
        try {
          await autoAfterGo(rfpId, getAccessToken())
          toast.success('Post-Go automation finished')
          onUpdated()
        } catch {
          toast.error('Post-Go automation failed — you can continue manually')
        }
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Update failed')
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]" data-tour="qualify">
      <div className="space-y-4">
        <section
          className="rounded-lg border border-border bg-card p-4"
          data-tour="qualify-vertical"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold">Vertical and approach</h3>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={suggesting || !canManage}
              onClick={() => void handleSuggestApproach()}
            >
              {suggesting ? 'Suggesting…' : 'Suggest an approach'}
            </Button>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium" htmlFor="rfp-vertical">
                Vertical
              </label>
              <select
                id="rfp-vertical"
                className="mt-1 h-9 w-full rounded-md border border-border bg-background px-2 text-sm"
                value={vertical}
                disabled={!canManage}
                onChange={(e) => {
                  const next = e.target.value
                  setVertical(next)
                  void persist({ vertical: next, segment: next || card.segment })
                }}
              >
                <option value="">Select vertical…</option>
                {verticalOptions.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
              {canManage ? (
                <AddVerticalRow
                  disabled={saving}
                  onAdd={(name) => {
                    setVertical(name)
                    void persist({ vertical: name, segment: name || card.segment })
                  }}
                />
              ) : null}
            </div>
            <Field
              label="Complexity"
              value={complexity}
              disabled={!canManage}
              onChange={setComplexity}
              onBlur={() => void persist({ complexity })}
            />
          </div>
          {approach ? (
            <div className="mt-3 rounded-md bg-muted/30 p-3">
              <div className="text-xs font-medium text-muted-foreground">
                Suggested approach
              </div>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">
                {approach}
              </p>
            </div>
          ) : null}
        </section>

        <section
          className="rounded-lg border border-border bg-card p-4"
          data-tour="rfp-card"
        >
          <h3 className="text-base font-semibold">RFP card</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {CARD_FIELDS.map((f) => (
              <Field
                key={f.key}
                label={f.label}
                type={f.type}
                value={card[f.key] ?? ''}
                disabled={!canManage || saving}
                onChange={(v) => setCard((c) => ({ ...c, [f.key]: v }))}
                onBlur={() => void saveCardField(f.key, card[f.key] ?? '')}
              />
            ))}
          </div>
          {(card.summary || rfp.summary) && (
            <div className="mt-4">
              <div className="text-xs font-medium text-muted-foreground">
                What the buyer wants
              </div>
              <p className="mt-1 text-sm leading-relaxed">
                {card.summary || rfp.summary}
              </p>
            </div>
          )}
          {canManage ? (
            <div className="mt-3">
              <label className="text-xs font-medium">Edit summary</label>
              <Textarea
                className="mt-1 min-h-20"
                value={card.summary ?? rfp.summary ?? ''}
                onChange={(e) =>
                  setCard((c) => ({ ...c, summary: e.target.value }))
                }
                onBlur={() =>
                  void saveCardField('summary', card.summary ?? '')
                }
              />
            </div>
          ) : null}
        </section>

        <section
          className="rounded-lg border border-border bg-card p-4"
          data-tour="deal-context"
        >
          <h3 className="text-base font-semibold">Deal context from sales</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {DEAL_FIELDS.map((f) =>
              f.type === 'sel' ? (
                <div key={f.key}>
                  <label className="text-xs font-medium">{f.label}</label>
                  <select
                    className="mt-1 h-9 w-full rounded-md border border-border bg-background px-2 text-sm"
                    value={deal[f.key] ?? ''}
                    disabled={!canManage}
                    onChange={(e) => void saveDealField(f.key, e.target.value)}
                  >
                    <option value="" />
                    {(f.opts ?? []).map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <Field
                  key={f.key}
                  label={f.label}
                  value={deal[f.key] ?? ''}
                  disabled={!canManage}
                  onChange={(v) => setDeal((d) => ({ ...d, [f.key]: v }))}
                  onBlur={() => void saveDealField(f.key, deal[f.key] ?? '')}
                />
              ),
            )}
          </div>
        </section>
      </div>

      <div className="space-y-4">
        <section
          className="rounded-lg border border-border bg-card p-4"
          data-tour="gonogo"
        >
          <h3 className="text-base font-semibold">Go / No-Go</h3>
          <p className="mt-2 text-xs text-muted-foreground">
            Score fit from the RFP card and your knowledge hub, then record the
            decision.
          </p>
          <Button
            type="button"
            className="mt-3"
            variant="secondary"
            disabled={assessing || !canManage}
            onClick={() => void handleAssess()}
          >
            {assessing ? 'Assessing…' : 'Assess this RFP'}
          </Button>

          {assessment ? (
            <div className="mt-4 space-y-2 rounded-md bg-muted/30 p-3">
              {assessment.score != null ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    Fit score
                  </span>
                  <span
                    className={cn(
                      'text-lg font-bold tabular-nums',
                      assessment.score >= 70
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : assessment.score >= 40
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-destructive',
                    )}
                  >
                    {assessment.score}/100
                  </span>
                </div>
              ) : null}
              {assessment.summary ? (
                <p className="text-sm leading-relaxed">{assessment.summary}</p>
              ) : null}
              {assessment.recommendation ? (
                <div className="text-sm font-medium">
                  Recommendation: {assessment.recommendation}
                </div>
              ) : null}
              {assessment.factors?.length ? (
                <div>
                  <div className="text-xs font-medium text-muted-foreground">
                    Factors
                  </div>
                  <ul className="mt-1 list-inside list-disc text-sm">
                    {assessment.factors.map((f, i) => (
                      <li key={i}>
                        {typeof f === 'string'
                          ? f
                          : `${f.name}: ${f.score}/10 — ${f.note}`}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {assessment.risks?.length ? (
                <div>
                  <div className="text-xs font-medium text-muted-foreground">
                    Risks
                  </div>
                  <ul className="mt-1 list-inside list-disc text-sm text-destructive">
                    {assessment.risks.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="mt-4 border-t border-border pt-4">
            {rfp.goDecision ? (
              <div className="space-y-3">
                <div>
                  <div className="text-xs text-muted-foreground">Decision</div>
                  <div
                    className={cn(
                      'text-lg font-semibold',
                      rfp.goDecision === 'No-Go'
                        ? 'text-destructive'
                        : 'text-emerald-700 dark:text-emerald-400',
                    )}
                  >
                    {rfp.goDecision}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {rfp.goReason}
                  </div>
                </div>
                {regretLetter ? (
                  <div className="rounded-md bg-muted/30 p-3">
                    <div className="text-xs font-medium text-muted-foreground">
                      Regret letter
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">
                      {regretLetter}
                    </p>
                  </div>
                ) : null}
                {rfp.goDecision !== 'No-Go' ? (
                  <Button type="button" className="w-full" asChild>
                    <Link to={`/rfps/${rfpId}/workspace/answer`}>
                      Go to answers →
                    </Link>
                  </Button>
                ) : null}
                {canManage ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      void persist({
                        goDecision: '',
                        goReason: '',
                        regretLetter: '',
                        stage: 'Qualify',
                      })
                    }
                  >
                    Change decision
                  </Button>
                ) : null}
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-medium">
                    Reason for the decision (required)
                  </label>
                  <Input
                    className="mt-1"
                    value={goReason}
                    disabled={!canManage}
                    onChange={(e) => setGoReason(e.target.value)}
                    placeholder="e.g. Strong fit, eligible, value worth the effort"
                  />
                </div>
                {canManage ? (
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" onClick={() => void decide('Go')}>
                      Go
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => void decide('Go with partner')}
                    >
                      Go with partner
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => void decide('No-Go')}
                    >
                      No-Go
                    </Button>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

function AddVerticalRow({
  onAdd,
  disabled,
}: {
  onAdd: (name: string) => void
  disabled?: boolean
}) {
  const [name, setName] = useState('')
  return (
    <div className="mt-2 flex gap-2">
      <Input
        className="h-8 text-sm"
        placeholder="Add vertical…"
        value={name}
        disabled={disabled}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' || !name.trim()) return
          e.preventDefault()
          onAdd(name.trim())
          setName('')
        }}
      />
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="shrink-0"
        disabled={disabled || !name.trim()}
        onClick={() => {
          onAdd(name.trim())
          setName('')
        }}
      >
        Add
      </Button>
    </div>
  )
}

function Field({
  label,
  value,
  onChange,
  onBlur,
  disabled,
  type = 'text',
}: {
  label: string
  value: string
  onChange: (v: string) => void
  onBlur?: () => void
  disabled?: boolean
  type?: 'text' | 'date'
}) {
  return (
    <div>
      <label className="text-xs font-medium">{label}</label>
      <Input
        className="mt-1"
        type={type}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
      />
    </div>
  )
}
