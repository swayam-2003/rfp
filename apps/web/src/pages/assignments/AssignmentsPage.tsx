import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/context/auth-context'
import { PeopleDirectoryPanel } from '@/features/settings/PeopleDirectoryPanel'
import { useLiveDocumentCollection } from '@/hooks/use-live-document-collection'
import {
  fetchMyAssignments,
  patchAssignment,
} from '@/lib/studio/settings-api'
import type { SmeAsk } from '@/lib/workspace/rfp-types'

export function AssignmentsPage() {
  const { getAccessToken } = useAuth()
  const [params] = useSearchParams()
  const tabParam = params.get('tab')
  const focusUserId = params.get('userId')
  const initialTab =
    tabParam === 'mine' || tabParam === 'people' || tabParam === 'all'
      ? tabParam
      : 'all'
  const { data: asks = [], isLoading, refetch } =
    useLiveDocumentCollection<SmeAsk>('asks')
  const [mine, setMine] = useState<SmeAsk[]>([])
  const [mineLoading, setMineLoading] = useState(false)

  useEffect(() => {
    setMineLoading(true)
    void fetchMyAssignments(getAccessToken())
      .then((rows) =>
        setMine(
          rows.map((r) => ({ id: r.id, ...(r.data as Omit<SmeAsk, 'id'>) })),
        ),
      )
      .catch(() => setMine([]))
      .finally(() => setMineLoading(false))
  }, [getAccessToken])

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <PageHeader
        title="Assignments"
        description="SME asks, what is assigned to you, and your people directory."
      />
      <Tabs defaultValue={initialTab} key={initialTab}>
        <TabsList>
          <TabsTrigger value="all">All assignments · {asks.length}</TabsTrigger>
          <TabsTrigger value="mine">Assigned to me · {mine.length}</TabsTrigger>
          <TabsTrigger value="people">People</TabsTrigger>
        </TabsList>
        <TabsContent value="all" className="mt-4">
          <AsksTable
            asks={asks}
            loading={isLoading}
            empty="No open assignments. Create asks from the Answer step when an SME is needed."
          />
        </TabsContent>
        <TabsContent value="mine" className="mt-4">
          <AsksTable
            asks={mine}
            loading={mineLoading}
            empty="Nothing assigned to you. Link your account under People (match your email) after an Admin adds you."
            onDone={(id) =>
              void patchAssignment(getAccessToken(), id, { status: 'done' })
                .then(() => {
                  toast.success('Marked done')
                  setMine((rows) => rows.filter((r) => r.id !== id))
                  void refetch()
                })
                .catch((e) =>
                  toast.error(e instanceof Error ? e.message : 'Update failed'),
                )
            }
          />
        </TabsContent>
        <TabsContent value="people" className="mt-4">
          <PeopleDirectoryPanel focusUserId={focusUserId} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

function AsksTable({
  asks,
  loading,
  empty,
  onDone,
}: {
  asks: SmeAsk[]
  loading: boolean
  empty: string
  onDone?: (id: string) => void
}) {
  return (
    <div
      className="rounded-lg border border-border bg-card"
      data-tour="assignments-table"
    >
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>RFP</TableHead>
            <TableHead>Question</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Due</TableHead>
            {onDone ? <TableHead /> : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableRow>
              <TableCell
                colSpan={onDone ? 5 : 4}
                className="text-muted-foreground"
              >
                Loading…
              </TableCell>
            </TableRow>
          ) : asks.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={onDone ? 5 : 4}
                className="text-muted-foreground"
              >
                {empty}
              </TableCell>
            </TableRow>
          ) : (
            asks.map((ask) => (
              <TableRow key={ask.id}>
                <TableCell>
                  {ask.rfpId ? (
                    <Link
                      className="text-primary"
                      to={`/rfps/${ask.rfpId}/workspace/answer`}
                    >
                      {ask.buyer ?? ask.rfpId}
                    </Link>
                  ) : (
                    '—'
                  )}
                </TableCell>
                <TableCell>
                  <span className="font-medium">{ask.ref}</span>{' '}
                  <span className="text-muted-foreground">{ask.q}</span>
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{ask.status ?? 'open'}</Badge>
                </TableCell>
                <TableCell>{ask.due ?? '—'}</TableCell>
                {onDone ? (
                  <TableCell className="text-right">
                    {ask.status !== 'done' ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => onDone(ask.id)}
                      >
                        Mark done
                      </Button>
                    ) : null}
                  </TableCell>
                ) : null}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  )
}
