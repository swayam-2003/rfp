import { useState } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { QueryErrorState } from '@/components/feedback/QueryErrorState'
import { Skeleton } from '@/components/ui/skeleton'
import {
  CategoryViews,
  type CategoryRow,
} from '@/components/views/CategoryViews'
import {
  readViewMode,
  ViewModeToggle,
  writeViewMode,
  type ViewMode,
} from '@/components/views/ViewModeToggle'
import { useApiQuery } from '@/hooks/use-api-query'

const VIEW_KEY = 'rfp-studio:view:categories'

export function CategoryHubPage() {
  const [viewMode, setViewMode] = useState<ViewMode>(() => readViewMode(VIEW_KEY, 'grid'))

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = useApiQuery<CategoryRow[]>(['categories', 'overview'], '/categories/overview')

  function onViewChange(mode: ViewMode) {
    setViewMode(mode)
    writeViewMode(VIEW_KEY, mode)
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Category Hub"
        description="Browse taxonomy used to classify RFPs and knowledge articles."
        actions={<ViewModeToggle value={viewMode} onChange={onViewChange} />}
      />
      {isError ? (
        <QueryErrorState error={error} onRetry={() => refetch()} />
      ) : isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-lg" />
          ))}
        </div>
      ) : (
        <CategoryViews rows={data ?? []} mode={viewMode} />
      )}
    </div>
  )
}