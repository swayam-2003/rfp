import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

const reviews = [
  { title: 'Technical approach', status: 'Awaiting SME', rfp: 'rfp-1038' },
  { title: 'Management volume', status: 'In review', rfp: 'rfp-1042' },
]

export function ReviewsPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Reviews" description="Quality gates before submission." />
      <div className="grid gap-4 md:grid-cols-2">
        {reviews.map((review) => (
          <Card key={review.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-lg">{review.title}</CardTitle>
              <Badge variant="outline">{review.status}</Badge>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Linked to {review.rfp}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}