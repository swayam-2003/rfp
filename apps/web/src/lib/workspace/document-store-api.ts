import { API_BASE_URL } from '@/lib/api-config'
import { apiRequest } from '@/lib/api-client'

export type WorkspaceDocument = { id: string; data: Record<string, unknown> }

export async function listDocumentsInCollection(
  collectionPath: string,
  token: string | null,
): Promise<WorkspaceDocument[]> {
  const q = new URLSearchParams({ path: collectionPath })
  return apiRequest<WorkspaceDocument[]>(`/workspace/documents/list?${q}`, { token })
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