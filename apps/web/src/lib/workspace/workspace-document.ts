import type { WorkspaceDocument } from '@/lib/workspace/document-store-api'

/** Payload fields for a workspace document row (nested or flat). */
export function workspaceDocPayload(
  row: WorkspaceDocument | (Record<string, unknown> & { id?: string }),
): Record<string, unknown> {
  const id = String(row.id ?? '')
  const nested = 'data' in row ? row.data : undefined
  if (
    nested &&
    typeof nested === 'object' &&
    !Array.isArray(nested) &&
    Object.keys(nested).length > 0
  ) {
    return nested as Record<string, unknown>
  }
  const { id: _id, data: _data, ...rest } = row as Record<string, unknown>
  return rest
}

export function normalizeWorkspaceDocument(
  raw: unknown,
): WorkspaceDocument {
  if (!raw || typeof raw !== 'object') {
    return { id: '', data: {} }
  }
  const row = raw as Record<string, unknown>
  const id = String(row.id ?? '')
  return { id, data: workspaceDocPayload({ id, ...row }) }
}

export type ApproachPlan = {
  at?: number
  headline?: string
  themes?: string[]
  steps?: string[]
  watch?: string[]
  emphasis?: string
  vertical?: string
  approach?: string
}

export function formatApproachPlan(value: unknown): string {
  if (value == null || value === '') return ''
  if (typeof value === 'string') return value
  if (typeof value !== 'object') return String(value)
  const plan = value as ApproachPlan
  if (typeof plan.approach === 'string' && plan.approach.trim()) {
    return plan.approach.trim()
  }
  const lines: string[] = []
  if (plan.headline) lines.push(plan.headline)
  if (plan.themes?.length) {
    lines.push('')
    plan.themes.forEach((t) => lines.push(`• ${t}`))
  }
  if (plan.steps?.length) {
    lines.push('')
    plan.steps.forEach((s, i) => lines.push(`${i + 1}. ${s}`))
  }
  if (plan.watch?.length) {
    lines.push('')
    plan.watch.forEach((w) => lines.push(`Watch: ${w}`))
  }
  if (plan.emphasis) {
    lines.push('')
    lines.push(`Emphasis: ${plan.emphasis}`)
  }
  return lines.join('\n').trim()
}

export function mapFactEntry(row: WorkspaceDocument): {
  id: string
  name?: string
  value?: string
} {
  const d = workspaceDocPayload(row)
  const name = String(d.name ?? d.fact ?? d.title ?? '').trim()
  const value = String(d.value ?? d.text ?? '').trim()
  return { id: row.id, name, value }
}