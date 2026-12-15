import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useAuth } from '@/context/auth-context'
import {
  listDocumentsInCollection,
  workspaceDocumentEventsUrl,
} from '@/lib/workspace/document-store-api'
import { workspaceDocPayload } from '@/lib/workspace/workspace-document'

export function useLiveDocumentCollection<T extends { id: string }>(
  collectionPath: string,
  map?: (doc: { id: string; data: Record<string, unknown> }) => T,
) {
  const { getAccessToken, isAuthenticated } = useAuth()
  const token = getAccessToken()
  const queryClient = useQueryClient()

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

  useEffect(() => {
    const url = workspaceDocumentEventsUrl(token)
    if (!url || !isAuthenticated) return
    const source = new EventSource(url)
    const reload = () => {
      void queryClient.invalidateQueries({ queryKey: ['workspace', collectionPath] })
    }
    source.onmessage = reload
    return () => source.close()
  }, [collectionPath, token, isAuthenticated, queryClient])

  return query
}