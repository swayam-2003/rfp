import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useLocation, useSearchParams } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { QueryErrorState } from '@/components/feedback/QueryErrorState'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/context/auth-context'
import { useSearchDialog } from '@/context/search-dialog-context'
import { apiRequest } from '@/lib/api-client'

type SearchHit = {
  id: string
  text: string
  score: number
  sourceType: string
  sourceId: string
}

export function SearchPage() {
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState(() => searchParams.get('q') ?? '')
  const { getAccessToken, isAuthenticated } = useAuth()
  const { openSearch } = useSearchDialog()

  useEffect(() => {
    const q = searchParams.get('q')
    if (q) setQuery(q)
  }, [searchParams])

  useEffect(() => {
    const focus = (location.state as { focusSearch?: boolean } | null)?.focusSearch
    if (focus) {
      openSearch()
    }
  }, [location.state, openSearch])

  const trimmed = query.trim()

  const { data, isFetching, isError, error, refetch } = useQuery({
    queryKey: ['search', trimmed],
    enabled: isAuthenticated && trimmed.length >= 2,
    queryFn: () =>
      apiRequest<SearchHit[]>(
        `/search?q=${encodeURIComponent(trimmed)}`,
        { token: getAccessToken() },
      ),
  })

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Search"
        description="Find RFPs, knowledge, and documents across your org."
      />
      <Input
        ref={inputRef}
        placeholder="Search by keyword…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="mb-4 cursor-text"
      />
      {isError ? (
        <QueryErrorState
          error={error}
          title="Search failed"
          onRetry={() => void refetch()}
          className="mb-4"
        />
      ) : null}
      <Card>
        <CardContent className="space-y-3 py-6 text-sm">
          {trimmed.length < 2 && (
            <p className="text-muted-foreground">
              Type at least 2 characters to search, or press Ctrl+K for quick search.
            </p>
          )}
          {isFetching && trimmed.length >= 2 && (
            <p className="text-muted-foreground">Searching…</p>
          )}
          {data?.map((hit) => (
            <SearchResult key={hit.id} hit={hit} />
          ))}
          {trimmed.length >= 2 && !isFetching && !isError && data?.length === 0 && (
            <p className="text-muted-foreground">No results.</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function SearchResult({ hit }: { hit: SearchHit }) {
  return (
    <div className="rounded-lg border border-border px-3 py-2">
      <p className="font-medium">{hit.text}</p>
      <p className="text-xs text-muted-foreground">
        {hit.sourceType} · {hit.score.toFixed(2)}
      </p>
    </div>
  )
}