import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useAuth } from '@/context/auth-context'
import { listDocumentsInCollection } from '@/lib/workspace/document-store-api'
import {
  acquireWorkspaceLiveSync,
  releaseWorkspaceLiveSync,
} from '@/lib/workspace/workspace-live-sync'
import { workspaceDocPayload } from '@/lib/workspace/workspace-document'

let liveSyncSubscribers = 0

export function useLiveDocumentCollection<T extends { id: string }>(
  collectionPath: string,
  map?: (doc: { id: string; data: Record<string, unknown> }) => T,
) {
  const { getAccessToken, isAuthenticated } = useAuth()
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!isAuthenticated) return
    const token = getAccessToken()
    if (!token) return
    liveSyncSubscribers += 1
    if (liveSyncSubscribers === 1) {
      acquireWorkspaceLiveSync(queryClient, token)
    }
    return () => {
      liveSyncSubscribers = Math.max(0, liveSyncSubscribers - 1)
      if (liveSyncSubscribers === 0) releaseWorkspaceLiveSync()
    }
  }, [getAccessToken, isAuthenticated, queryClient])

  const query = useQuery({
    queryKey: ['workspace', collectionPath],
    queryFn: async () => {
      const rows = await listDocumentsInCollection(collectionPath, getAccessToken())
      const mapper =
        map ??
        ((row: { id: string; data: Record<string, unknown> }) =>
          ({ id: row.id, ...workspaceDocPayload(row) }) as T)
      return rows.map((row) => mapper(row))
    },
    enabled: isAuthenticated && collectionPath.length > 0,
    staleTime: 30_000,
  })

  return query
}