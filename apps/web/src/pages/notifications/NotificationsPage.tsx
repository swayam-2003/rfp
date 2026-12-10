import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useApiQuery } from '@/hooks/use-api-query'

type NotificationRow = {
  id: string
  title: string
  body: string
  readAt: string | null
  createdAt: string
}

export function NotificationsPage() {
  const { data, isLoading } = useApiQuery<NotificationRow[]>(
    ['notifications'],
    '/notifications',
  )

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Notifications" description="Recent activity in your workspace." />
      <ul className="space-y-3">
        {isLoading &&
          Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-lg" />
          ))}
        {data?.map((item) => (
          <li key={item.id}>
            <Card>
              <CardContent className="flex items-center justify-between gap-4 py-4 text-sm">
                <div>
                  <p className="font-medium">{item.title}</p>
                  <p className="text-muted-foreground">{item.body}</p>
                </div>
                {!item.readAt ? <Badge>New</Badge> : null}
              </CardContent>
            </Card>
          </li>
        ))}
        {!isLoading && (!data || data.length === 0) && (
          <p className="text-sm text-muted-foreground">No notifications yet.</p>
        )}
      </ul>
    </div>
  )
}