import { PageHeader } from '@/components/layout/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

const articles = [
  { title: 'FedRAMP moderate baseline', updated: '2d ago' },
  { title: 'Healthcare BAA language library', updated: '4d ago' },
  { title: 'Past performance narrative template', updated: '1w ago' },
]

export function KnowledgeHubPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Knowledge Hub"
        description="Reusable answers, compliance snippets, and win themes."
      />
      <div className="grid gap-4">
        {articles.map((article) => (
          <Card key={article.title}>
            <CardHeader>
              <CardTitle className="text-lg">{article.title}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Updated {article.updated}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}