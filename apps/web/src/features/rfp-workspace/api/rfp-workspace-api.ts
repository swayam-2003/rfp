import { API_BASE_URL } from '@/lib/api-config'
import { apiRequest } from '@/lib/api-client'
import { apiUpload } from '@/lib/api-upload'
import { postWorkspaceSse } from '@/lib/api-sse-post'

export type IngestParseResult = {
  kind: 'excel' | 'text'
  fileName: string
  card?: {
    buyer?: string
    title?: string
    tenderNo?: string
    segment?: string
    vertical?: string
    value?: string
    emd?: string
    issueDate?: string
    dueDate?: string
    preBidDate?: string
    mode?: string
    contact?: string
    validity?: string
    summary?: string
  }
  libraryPairs?: Array<{
    q: string
    a: string
    tags?: string[]
    section?: string
  }>
  requirements: Array<{
    ref?: string
    section?: string
    text: string
    mandatory?: boolean
    answer?: string
    compliance?: string
  }>
  previewRows?: string[]
  extraction?: Record<string, unknown>
}

export async function parseIngestFile(file: File, token: string | null) {
  const form = new FormData()
  form.append('file', file)
  return apiUpload<IngestParseResult>('/workspace/ingest/parse', form, token)
}

export async function createRfpFromIngest(
  body: Record<string, unknown>,
  token: string | null,
) {
  return apiRequest<{ id: string }>('/workspace/ingest/create', {
    method: 'POST',
    body,
    token,
  })
}

export async function createRfpFromIngestStream(
  body: Record<string, unknown>,
  token: string | null,
  onProgress?: (done: number, total: number) => void,
) {
  return postWorkspaceSse<{ id: string }>(
    '/workspace/ingest/create-stream',
    body,
    token,
    (data) => {
      if (data.phase === 'creating' && typeof data.done === 'number') {
        onProgress?.(data.done, Number(data.total ?? 0))
      }
    },
  )
}

export async function autoAfterGoStream(
  rfpId: string,
  token: string | null,
  onProgress?: (p: {
    done: number
    total: number
    drafted: number
  }) => void,
) {
  return postWorkspaceSse<{ drafted: number; total: number }>(
    `/workspace/ai/rfps/${rfpId}/auto-after-go/stream`,
    {},
    token,
    (data) => {
      if (data.phase === 'drafting' && typeof data.done === 'number') {
        onProgress?.({
          done: data.done,
          total: Number(data.total ?? 0),
          drafted: Number(data.drafted ?? 0),
        })
      }
    },
  )
}

export async function createSampleRfp(token: string | null) {
  return apiRequest<{ id: string }>('/workspace/ingest/sample', {
    method: 'POST',
    token,
  })
}

export async function patchRfpHeader(
  rfpId: string,
  patch: Record<string, unknown>,
  token: string | null,
) {
  return apiRequest(`/workspace/rfps/${rfpId}`, {
    method: 'PATCH',
    body: { patch },
    token,
  })
}

export async function deleteRfp(rfpId: string, token: string | null) {
  return apiRequest<{ ok: true; id: string }>(`/workspace/rfps/${rfpId}`, {
    method: 'DELETE',
    token,
  })
}

export async function patchRequirement(
  rfpId: string,
  requirementId: string,
  patch: Record<string, unknown>,
  token: string | null,
) {
  return apiRequest(`/workspace/rfps/${rfpId}/requirements/${requirementId}`, {
    method: 'PATCH',
    body: { patch },
    token,
  })
}

export type DraftRequirementAiResult = {
  answer: string
  compliance: string
  confidence?: string
  status?: string
  source?: string
  sourcesUsed?: Array<{
    id: string
    kind: 'library' | 'fact' | 'source'
    label: string
    snippet: string
    score?: number
  }>
}

export async function draftRequirementWithAi(
  rfpId: string,
  requirementId: string,
  token: string | null,
) {
  return apiRequest<DraftRequirementAiResult>(
    `/workspace/ai/rfps/${rfpId}/requirements/${requirementId}/draft`,
    { method: 'POST', token },
  )
}

export async function createSmeAsk(
  body: {
    rfpId: string
    requirementId: string
    personId?: string
    due?: string
    note?: string
  },
  token: string | null,
) {
  return apiRequest<{ id: string }>('/workspace/assignments/sme-ask', {
    method: 'POST',
    body,
    token,
  })
}

export async function listOpenSmeAsks(token: string | null) {
  return apiRequest<Array<{ id: string; data: Record<string, unknown> }>>(
    '/workspace/assignments',
    { token },
  )
}

export async function searchDirectoryUsers(q: string, token: string | null) {
  const params = new URLSearchParams({ q })
  return apiRequest<Array<{ id: string; name: string; email: string }>>(
    `/workspace/directory/users?${params}`,
    { token },
  )
}

export async function restoreWorkspaceBackup(
  backup: Record<string, unknown>,
  token: string | null,
) {
  return apiRequest<{ records: number; blobs: number }>(
    '/workspace/admin/restore-backup',
    { method: 'POST', body: backup, token },
  )
}

export async function downloadComplianceMatrix(
  rfpId: string,
  token: string | null,
): Promise<Blob> {
  const res = await fetch(
    `${API_BASE_URL}/workspace/rfps/${rfpId}/export/compliance-matrix.xlsx`,
    {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    },
  )
  if (!res.ok) {
    throw new Error('Export failed')
  }
  return res.blob()
}

export async function listMyAuditEntries(token: string | null) {
  return apiRequest<Array<{ id: string; data: Record<string, unknown> }>>(
    '/workspace/audit/mine',
    { token },
  )
}

export async function listCollectionByName(collectionName: string, token: string | null) {
  return apiRequest<Array<{ id: string; data: Record<string, unknown> }>>(
    `/workspace/collections/${collectionName}`,
    { token },
  )
}

export async function assessRfp(rfpId: string, token: string | null) {
  return apiRequest<{
    score?: number
    recommendation?: string
    summary?: string
    factors?: Array<{ name: string; score: number; note: string }>
    risks?: string[]
  }>(`/workspace/ai/rfps/${rfpId}/assess`, { method: 'POST', token })
}

export async function suggestApproach(rfpId: string, token: string | null) {
  return apiRequest<{
    headline?: string
    themes?: string[]
    steps?: string[]
    watch?: string[]
    emphasis?: string
    approach?: string
  }>(`/workspace/ai/rfps/${rfpId}/approach`, { method: 'POST', token })
}

export async function decideRegret(
  rfpId: string,
  token: string | null,
  reason?: string,
) {
  return apiRequest<{ letter?: string }>(
    `/workspace/ai/rfps/${rfpId}/decide-regret`,
    { method: 'POST', body: reason ? { reason } : {}, token },
  )
}

export async function autoAfterGo(rfpId: string, token: string | null) {
  return apiRequest<{ drafted: number; total: number }>(
    `/workspace/ai/rfps/${rfpId}/auto-after-go`,
    { method: 'POST', token },
  )
}

export async function generateOutcomeEmails(rfpId: string, token: string | null) {
  return apiRequest<{
    emails: Array<{ audience: string; subject: string; body: string }>
  }>(`/workspace/ai/rfps/${rfpId}/emails`, { method: 'POST', token })
}