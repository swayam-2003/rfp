import { API_BASE_URL } from './api-config'

export async function fetchDocumentBlob(
  documentId: string,
  token: string | null,
  mode: 'content' | 'download' = 'content',
): Promise<Blob> {
  const response = await fetch(`${API_BASE_URL}/documents/${documentId}/${mode}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!response.ok) {
    throw new Error('Could not load file')
  }
  return response.blob()
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}