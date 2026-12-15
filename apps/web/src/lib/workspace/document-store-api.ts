import { API_BASE_URL } from '@/lib/api-config'
import { apiRequest } from '@/lib/api-client'
import { normalizeWorkspaceDocument } from '@/lib/workspace/workspace-document'

export type WorkspaceDocument = { id: string; data: Record<string, unknown> }

export async function listDocumentsInCollection(
  collectionPath: string,
  token: string | null,
): Promise<WorkspaceDocument[]> {
  const q = new URLSearchParams({ path: collectionPath })
  const raw = await apiRequest<unknown>(`/workspace/documents/list?${q}`, { token })
  if (!Array.isArray(raw)) return []
  return raw.map((row) => normalizeWorkspaceDocument(row))
}

export async function writeWorkspaceDocument(
  body: {
    op: 'set' | 'update' | 'delete'
    path: string
    id: string
    data?: Record<string, unknown>
  },
  token: string | null,
) {
  return apiRequest<{ ok: boolean }>('/workspace/documents/write', {
    method: 'POST',
    body,
    token,
  })
}

export function workspaceDocumentEventsUrl(token: string | null): string | null {
  if (!token) return null
  return `${API_BASE_URL}/workspace/documents/events?access_token=${encodeURIComponent(token)}`
}