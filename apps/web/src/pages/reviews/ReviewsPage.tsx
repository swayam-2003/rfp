import { Link } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useLiveDocumentCollection } from '@/hooks/use-live-document-collection'

type ModuleReview = {
  id: string
  rfpId?: string
  module?: string
  status?: string
  reviewerId?: string
}

export function ReviewsPage() {
  const { data: reviews = [] } = useLiveDocumentCollection<ModuleReview>('reviews')

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <PageHeader
        title="Module reviews"
        description="Peer review packages for authored RFP modules."
      />
      {reviews.length === 0 ? (
        <p className="text-sm text-muted-foreground">No module reviews in your workspace yet.</p>
      ) : (
        reviews.map((review) => (
          <Card key={review.id}>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">{review.module ?? review.id}</CardTitle>
              <Badge>{review.status ?? 'sent'}</Badge>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              {review.rfpId ? (
                <Link className="text-primary" to={`/rfps/${review.rfpId}/workspace/review`}>
                  Open RFP workspace
                </Link>
              ) : (
                'No linked RFP'
              )}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  )
}