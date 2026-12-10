import { useState } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { QueryErrorState } from '@/components/feedback/QueryErrorState'
import {
  DashboardCategoryViews,
  type DashboardCategoryRow,
} from '@/components/views/DashboardCategoryViews'
import {
  DeadlineViews,
  type DeadlineRow,
} from '@/components/views/DeadlineViews'
import {
  readViewMode,
  ViewModeToggle,
  writeViewMode,
  type ViewMode,
} from '@/components/views/ViewModeToggle'
import { useAuth } from '@/context/auth-context'
import { useApiQuery } from '@/hooks/use-api-query'

type DashboardSummary = {
  rfps: number
  openQuestions: number
  staleEntries: number
}

const VIEW_KEY = 'rfp-studio:view:dashboard'

export function DashboardPage() {
  const { user } = useAuth()
  const [viewMode, setViewMode] = useState<ViewMode>(() => readViewMode(VIEW_KEY, 'grid'))
  const [insightTab, setInsightTab] = useState<'deadlines' | 'categories'>('deadlines')

  const { data: summary, isLoading: summaryLoading } = useApiQuery<DashboardSummary>(
    ['dashboard', 'summary'],
    '/dashboard/summary',
  )

  const deadlinesQuery = useApiQuery<DeadlineRow[]>(
    ['dashboard', 'deadlines'],
    '/dashboard/deadlines',
  )

  const categoriesQuery = useApiQuery<DashboardCategoryRow[]>(
    ['dashboard', 'categories'],
    '/dashboard/categories',
  )

  const stats = [
    { label: 'RFPs', value: summary?.rfps ?? 0, href: '/rfps' },
    { label: 'Open questions', value: summary?.openQuestions ?? 0, href: '/rfps' },
    { label: 'Stale knowledge', value: summary?.staleEntries ?? 0, href: '/knowledge' },
    { label: 'Pipeline', value: '—', href: '/pipeline' },
  ]

  function onViewChange(mode: ViewMode) {
    setViewMode(mode)
    writeViewMode(VIEW_KEY, mode)
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <PageHeader
        title={`Welcome back, ${user?.name ?? 'team'}`}
        description="Track proposals, assignments, and knowledge in one workspace."
        actions={
          <Button asChild>
            <Link to="/rfps/upload">Upload RFP</Link>
          </Button>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-medium text-muted-foreground">
                {stat.label}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex items-end justify-between">
              {summaryLoading ? (
                <Skeleton className="h-9 w-16" />
              ) : (
                <p className="text-3xl font-semibold">{stat.value}</p>
              )}
              <Button asChild variant="link" size="sm">
                <Link to={stat.href}>Open</Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-semibold">Pipeline insights</h2>
          <ViewModeToggle value={viewMode} onChange={onViewChange} />
        </div>

        <Tabs
          value={insightTab}
          onValueChange={(v) => setInsightTab(v as 'deadlines' | 'categories')}
        >
          <TabsList>
            <TabsTrigger value="deadlines" className="cursor-pointer">
              Deadlines
            </TabsTrigger>
            <TabsTrigger value="categories" className="cursor-pointer">
              Categories
            </TabsTrigger>
          </TabsList>
          <TabsContent value="deadlines" className="mt-4">
            {deadlinesQuery.isError ? (
              <QueryErrorState
                error={deadlinesQuery.error}
                onRetry={() => deadlinesQuery.refetch()}
              />
            ) : deadlinesQuery.isLoading ? (
              <Skeleton className="h-40 w-full rounded-lg" />
            ) : (
              <DeadlineViews rows={deadlinesQuery.data ?? []} mode={viewMode} />
            )}
          </TabsContent>
          <TabsContent value="categories" className="mt-4">
            {categoriesQuery.isError ? (
              <QueryErrorState
                error={categoriesQuery.error}
                onRetry={() => categoriesQuery.refetch()}
              />
            ) : categoriesQuery.isLoading ? (
              <Skeleton className="h-40 w-full rounded-lg" />
            ) : (
              <DashboardCategoryViews rows={categoriesQuery.data ?? []} mode={viewMode} />
            )}
          </TabsContent>
        </Tabs>

      </section>
    </div>
  )
}