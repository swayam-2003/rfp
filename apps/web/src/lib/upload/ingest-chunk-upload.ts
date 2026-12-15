import { API_BASE_URL } from '@/lib/api-config'
import { parseApiError } from '@/lib/api-error'
import type { IngestParseResult } from '@/features/rfp-workspace/api/rfp-workspace-api'

/** Keep in sync with API `INGEST_UPLOAD_CHUNK_BYTES` (2 MiB). */
export const INGEST_CHUNK_BYTES = 2 * 1024 * 1024

export const INGEST_ACCEPT =
  '.xlsx,.xls,.csv,.pdf,.docx,.doc,.txt'

export type IngestUploadProgress = {
  phase: 'uploading' | 'parsing' | 'idle' | 'cancelled'
  filesTotal: number
  filesDone: number
  bytesTotal: number
  bytesUploaded: number
  currentFileName?: string
}

type UploadOptions = {
  token: string | null
  signal?: AbortSignal
  onProgress?: (progress: IngestUploadProgress) => void
}

function chunkCount(file: File): number {
  return Math.max(1, Math.ceil(file.size / INGEST_CHUNK_BYTES))
}

async function apiJson<T>(
  path: string,
  init: RequestInit,
  token: string | null,
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.body instanceof FormData
        ? {}
        : { 'Content-Type': 'application/json' }),
      ...(init.headers ?? {}),
    },
    signal: init.signal,
  })
  if (!response.ok) {
    const payload = await response.json().catch(() => null)
    const err = parseApiError(response.status, response.statusText, payload)
    throw Object.assign(new Error(err.message), err)
  }
  return response.json() as Promise<T>
}

async function cancelQuietly(sessionId: string, token: string | null) {
  try {
    await apiJson(`/workspace/ingest/upload/sessions/${sessionId}`, {
      method: 'DELETE',
    }, token)
  } catch {
    // ignore
  }
}

export async function uploadAndParseIngestFiles(
  files: File[],
  { token, signal, onProgress }: UploadOptions,
): Promise<IngestParseResult> {
  if (!files.length) throw new Error('Choose at least one file')

  const bytesTotal = files.reduce((n, f) => n + f.size, 0)
  let bytesUploaded = 0
  let filesDone = 0

  const report = (patch: Partial<IngestUploadProgress>) => {
    onProgress?.({
      phase: 'uploading',
      filesTotal: files.length,
      filesDone,
      bytesTotal,
      bytesUploaded,
      ...patch,
    })
  }

  report({})

  const session = await apiJson<{
    sessionId: string
    files: Array<{ fileIndex: number; fileName: string; totalChunks: number }>
  }>(
    '/workspace/ingest/upload/sessions',
    {
      method: 'POST',
      body: JSON.stringify({
        files: files.map((f) => ({
          fileName: f.name,
          totalChunks: chunkCount(f),
          mimeType: f.type || undefined,
        })),
      }),
      signal,
    },
    token,
  )

  const sessionId = session.sessionId

  try {
    for (let fileIndex = 0; fileIndex < files.length; fileIndex++) {
      const file = files[fileIndex]!
      const totalChunks = chunkCount(file)
      report({ currentFileName: file.name, filesDone })

      for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
        if (signal?.aborted) throw new DOMException('Upload cancelled', 'AbortError')

        const start = chunkIndex * INGEST_CHUNK_BYTES
        const blob = file.slice(start, start + INGEST_CHUNK_BYTES)
        const form = new FormData()
        form.append('chunk', blob, `${file.name}.part`)
        form.append('chunkIndex', String(chunkIndex))

        await apiJson(
          `/workspace/ingest/upload/sessions/${sessionId}/files/${fileIndex}/chunks`,
          { method: 'POST', body: form, signal },
          token,
        )

        bytesUploaded += blob.size
        report({ currentFileName: file.name })
      }

      await apiJson(
        `/workspace/ingest/upload/sessions/${sessionId}/files/${fileIndex}/complete`,
        { method: 'POST', signal },
        token,
      )
      filesDone += 1
      report({ filesDone, currentFileName: file.name })
    }

    onProgress?.({
      phase: 'parsing',
      filesTotal: files.length,
      filesDone: files.length,
      bytesTotal,
      bytesUploaded: bytesTotal,
    })

    return await apiJson<IngestParseResult>(
      `/workspace/ingest/upload/sessions/${sessionId}/parse`,
      { method: 'POST', signal },
      token,
    )
  } catch (error) {
    if (signal?.aborted || (error instanceof DOMException && error.name === 'AbortError')) {
      await cancelQuietly(sessionId, token)
      onProgress?.({
        phase: 'cancelled',
        filesTotal: files.length,
        filesDone,
        bytesTotal,
        bytesUploaded,
      })
      throw new Error('Upload cancelled')
    }
    await cancelQuietly(sessionId, token)
    throw error
  }
}