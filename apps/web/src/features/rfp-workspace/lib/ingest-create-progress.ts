export type PostCreateMode = 'qualify' | 'assess' | 'draft'

export type IngestJobPhase = 'creating' | 'assessing' | 'drafting'

export type IngestCreateJob = {
  phase: IngestJobPhase
  done: number
  total: number
  drafted?: number
  label: string
}

const WEIGHT = {
  qualify: { create: 1, assess: 0, draft: 0 },
  assess: { create: 0.72, assess: 0.28, draft: 0 },
  draft: { create: 0.32, assess: 0.08, draft: 0.6 },
} as const

export function ingestJobPercent(
  mode: PostCreateMode,
  job: IngestCreateJob,
): number {
  const w = WEIGHT[mode]
  if (job.phase === 'creating' && job.total > 0) {
    return Math.min(100, Math.round((job.done / job.total) * w.create * 100))
  }
  if (job.phase === 'assessing') {
    return Math.min(100, Math.round((w.create + w.assess * 0.65) * 100))
  }
  if (job.phase === 'drafting' && job.total > 0) {
    const tail = (job.done / job.total) * w.draft
    return Math.min(100, Math.round((w.create + w.assess + tail) * 100))
  }
  return 0
}

export function ingestJobLabel(job: IngestCreateJob): string {
  if (job.label) return job.label
  if (job.phase === 'creating') {
    return `Saving requirements ${job.done}/${job.total}…`
  }
  if (job.phase === 'assessing') return 'Running Go / No-Go assessment…'
  if (job.phase === 'drafting') {
    const drafted = job.drafted ?? 0
    return `AI drafting answers ${job.done}/${job.total} · ${drafted} filled`
  }
  return 'Working…'
}