import { API_BASE_URL } from '@/lib/api-config'
import { apiUpload } from '@/lib/api-upload'
import { writeWorkspaceDocument } from '@/lib/workspace/document-store-api'

export async function uploadKnowledgeSource(
  file: File,
  token: string | null,
  opts?: { restricted?: boolean; parse?: boolean },
) {
  const form = new FormData()
  form.append('file', file)
  const q = new URLSearchParams()
  if (opts?.restricted) q.set('restricted', '1')
  if (opts?.parse === false) q.set('parse', '0')
  const suffix = q.toString() ? `?${q}` : ''
  return apiUpload<{
    id: string
    libraryCount: number
    factCount: number
    chars: number
  }>(`/workspace/knowledge/sources/upload${suffix}`, form, token)
}

export function saveFact(
  token: string | null,
  id: string,
  data: { name: string; value: string },
) {
  return writeWorkspaceDocument(
    { op: 'set', path: 'facts', id, data: { ...data, updatedAt: Date.now() } },
    token,
  )
}

export function deleteFact(token: string | null, id: string) {
  return writeWorkspaceDocument({ op: 'delete', path: 'facts', id }, token)
}

export function saveLibraryEntry(
  token: string | null,
  id: string,
  data: Record<string, unknown>,
) {
  return writeWorkspaceDocument(
    { op: 'set', path: 'library', id, data },
    token,
  )
}

export function deleteLibraryEntry(token: string | null, id: string) {
  return writeWorkspaceDocument({ op: 'delete', path: 'library', id }, token)
}

export function deleteSource(token: string | null, id: string) {
  return writeWorkspaceDocument({ op: 'delete', path: 'sources', id }, token)
}

export function patchSource(
  token: string | null,
  id: string,
  data: Record<string, unknown>,
) {
  return writeWorkspaceDocument(
    { op: 'update', path: 'sources', id, data },
    token,
  )
}

/** Used only for View modal — text may already be on the doc. */
export function sourceDownloadUrl() {
  return `${API_BASE_URL}/workspace/knowledge/sources/upload`
}
