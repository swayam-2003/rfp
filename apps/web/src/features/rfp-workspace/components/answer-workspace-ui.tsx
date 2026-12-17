import { Badge } from '@/components/ui/badge'
import type {
  KnowledgeSourceUsed,
  WorkspaceRequirement,
} from '@/lib/workspace/rfp-types'
import { cn } from '@/lib/utils'
import { dedupeKnowledgeSources } from '@/features/rfp-workspace/lib/dedupe-knowledge-sources'
import { splitRequirementBlocks } from '@/features/rfp-workspace/lib/format-requirement-text'

export function complianceTone(compliance: string): string {
  switch (compliance) {
    case 'Fully Compliant':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
    case 'Partially Compliant':
    case 'Customisation':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200'
    case 'Not Compliant':
    case 'Needs input':
      return 'border-destructive/30 bg-destructive/10 text-destructive'
    default:
      return 'border-border bg-muted/40 text-foreground'
  }
}

export function ComplianceChip({ compliance }: { compliance: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
        complianceTone(compliance),
      )}
    >
      {compliance}
    </span>
  )
}

export function StatusBadge({ status }: { status?: string }) {
  const label = status ?? 'new'
  const tone =
    label === 'approved'
      ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
      : label === 'draft'
        ? 'bg-amber-500/15 text-amber-900 dark:text-amber-200'
        : 'bg-muted text-muted-foreground'
  return (
    <Badge variant="outline" className={cn('border-transparent capitalize', tone)}>
      {label}
    </Badge>
  )
}

export function QuestionCard({ requirement }: { requirement: WorkspaceRequirement }) {
  const blocks = splitRequirementBlocks(requirement.text ?? '')
  const displayRef = requirement.ref || `Q${requirement.n ?? '—'}`

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="flex flex-wrap items-center gap-2 border-b border-border/80 bg-muted/20 px-4 py-3">
        <span className="rounded-md bg-primary/10 px-2 py-0.5 font-mono text-xs font-semibold text-primary">
          {displayRef}
        </span>
        {requirement.section ? (
          <span className="rounded-full bg-background px-2.5 py-0.5 text-xs font-medium text-muted-foreground ring-1 ring-border">
            {requirement.section}
          </span>
        ) : null}
        {requirement.mandatory ? (
          <Badge variant="secondary" className="text-[10px] uppercase tracking-wide">
            Mandatory
          </Badge>
        ) : null}
        {requirement.type ? (
          <span className="text-xs text-muted-foreground">{requirement.type}</span>
        ) : null}
        {requirement.sheet ? (
          <span className="text-xs text-muted-foreground">Sheet: {requirement.sheet}</span>
        ) : null}
      </div>
      <div className="px-4 py-4">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Buyer requirement
        </p>
        <div className="sidebar-nav-scroll mt-2 max-h-[min(16rem,38vh)] overflow-y-auto">
          {blocks.length > 1 ? (
            <ol className="list-decimal space-y-3 pl-5 text-[0.9375rem] leading-relaxed text-foreground">
              {blocks.map((block) => (
                <li key={block.slice(0, 48)} className="whitespace-pre-wrap">
                  {block}
                </li>
              ))}
            </ol>
          ) : (
            <p
              className={cn(
                'whitespace-pre-wrap text-foreground',
                (requirement.text?.length ?? 0) < 80
                  ? 'text-lg font-semibold leading-snug'
                  : 'text-[0.9375rem] leading-relaxed',
              )}
            >
              {requirement.text?.trim() || '—'}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}

export function AnswerExportPreview({
  requirement,
  answer,
  compliance,
}: {
  requirement: WorkspaceRequirement
  answer: string
  compliance: string
}) {
  const title =
    requirementPreviewTitle(requirement) ||
    requirement.section ||
    requirement.ref ||
    'Requirement'

  const trimmed = answer.trim()
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0

  return (
    <section
      className="flex h-full min-h-[14rem] flex-col overflow-hidden rounded-xl border border-border bg-gradient-to-b from-muted/15 to-card shadow-sm"
      aria-label="Answer preview"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-4 py-2.5">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Preview in export
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {wordCount > 0 ? (
            <span className="text-xs tabular-nums text-muted-foreground">
              {wordCount} word{wordCount === 1 ? '' : 's'}
            </span>
          ) : null}
          <ComplianceChip compliance={compliance} />
        </div>
      </div>
      <div className="flex flex-1 flex-col px-4 py-4">
        <h3 className="text-base font-semibold leading-snug text-foreground">{title}</h3>
        <InputPreviewBox text={trimmed} />
      </div>
    </section>
  )
}

function InputPreviewBox({ text }: { text: string }) {
  if (!text) {
    return (
      <div className="mt-3 flex flex-1 items-center justify-center rounded-lg border border-dashed border-border/80 bg-background/50 px-4 py-8 text-center">
        <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
          Type or draft an answer — this panel shows how it will read in the Excel and
          proposal export.
        </p>
      </div>
    )
  }

  return (
    <div className="mt-3 flex-1 rounded-lg border border-border/60 bg-background px-4 py-3 shadow-inner">
      <p className="whitespace-pre-wrap text-[0.9375rem] leading-7 text-foreground">{text}</p>
    </div>
  )
}

/** Short heading for preview when requirement text is long. */
function requirementPreviewTitle(requirement: WorkspaceRequirement): string {
  const text = (requirement.text ?? '').trim()
  if (!text) return ''
  const firstBlock = splitRequirementBlocks(text)[0] ?? text
  const flat = firstBlock.replace(/\s+/g, ' ')
  if (flat.length <= 140) return flat
  return `${flat.slice(0, 137)}…`
}

const SOURCE_KIND_LABEL: Record<KnowledgeSourceUsed['kind'], string> = {
  library: 'Answer library',
  fact: 'Approved fact',
  source: 'Source doc',
}

export function KnowledgeUsedHint({
  sources,
  className,
}: {
  sources?: KnowledgeSourceUsed[]
  className?: string
}) {
  const unique = dedupeKnowledgeSources(sources)
  if (!unique.length) return null

  return (
    <span className={cn('group relative inline-flex', className)}>
      <span className="cursor-help rounded-full border border-primary/25 bg-primary/8 px-2 py-0.5 text-[11px] font-medium text-primary">
        Knowledge used · {unique.length}
      </span>
      <div
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-0 z-50 mb-2 hidden w-[min(22rem,90vw)] rounded-lg border border-border bg-card p-3 text-left shadow-lg group-hover:block group-focus-within:block"
      >
        <p className="text-xs font-semibold text-foreground">Sources for this draft</p>
        <ul className="mt-2 max-h-48 space-y-2 overflow-y-auto">
          {unique.map((s, index) => (
            <li key={`${s.kind}-${s.id}`} className="text-xs">
              <span className="font-mono text-[10px] text-primary">#{index + 1}</span>{' '}
              <span className="font-medium text-foreground">{s.label}</span>
              <span className="ml-1 rounded bg-muted px-1 text-[10px] text-muted-foreground">
                {SOURCE_KIND_LABEL[s.kind]}
              </span>
              {s.score != null && s.score > 0 ? (
                <span className="ml-1 text-[10px] tabular-nums text-muted-foreground">
                  match {s.score}
                </span>
              ) : null}
              <p className="mt-0.5 leading-snug text-muted-foreground">{s.snippet}</p>
            </li>
          ))}
        </ul>
      </div>
    </span>
  )
}

export function KnowledgeUsedList({
  sources,
}: {
  sources?: KnowledgeSourceUsed[]
}) {
  const unique = dedupeKnowledgeSources(sources)
  if (!unique.length) return null
  return (
    <section className="rounded-lg border border-primary/20 bg-primary/5 px-3 py-2.5">
      <p className="text-xs font-semibold text-foreground">
        Knowledge hub ({unique.length} source{unique.length > 1 ? 's' : ''} used)
      </p>
      <ul className="mt-1.5 space-y-1.5">
        {unique.map((s, index) => (
          <li key={`${s.kind}-${s.id}`} className="text-xs leading-snug">
            <span className="font-mono font-semibold text-primary">#{index + 1}</span>{' '}
            <span className="text-muted-foreground">{SOURCE_KIND_LABEL[s.kind]} —</span>{' '}
            <span className="font-medium text-foreground">{s.label}</span>
            <p className="mt-0.5 line-clamp-2 text-muted-foreground">{s.snippet}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}