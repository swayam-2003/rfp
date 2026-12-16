import { writeWorkspaceDocument } from '@/lib/workspace/document-store-api'

export async function ensureVerticalInHub(
  name: string,
  existingNames: string[],
  token: string | null,
): Promise<boolean> {
  const trimmed = name.trim()
  if (!trimmed || !token) return false
  const known = new Set(existingNames.map((n) => n.trim().toLowerCase()))
  if (known.has(trimmed.toLowerCase())) return false
  const id = crypto.randomUUID().replace(/-/g, '').slice(0, 16)
  await writeWorkspaceDocument(
    {
      op: 'set',
      path: 'verticals',
      id,
      data: { name: trimmed, updatedAt: Date.now() },
    },
    token,
  )
  return true
}