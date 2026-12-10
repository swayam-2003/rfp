import { useState } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useLiveDocumentCollection } from '@/hooks/use-live-document-collection'

type KnowledgeDoc = {
  id: string
  title?: string
  text?: string
  q?: string
  a?: string
  updatedAt?: number
}

export function KnowledgeHubPage() {
  const [tab, setTab] = useState('library')
  const { data: library = [] } = useLiveDocumentCollection<KnowledgeDoc>('library')
  const { data: facts = [] } = useLiveDocumentCollection<KnowledgeDoc>('facts')
  const { data: sources = [] } = useLiveDocumentCollection<KnowledgeDoc>('sources')

  const rows = tab === 'library' ? library : tab === 'facts' ? facts : sources

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <PageHeader
        title="Knowledge hub"
        description="Reusable answers, approved facts, and source documents."
      />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList data-tour="knowledge-tabs">
          <TabsTrigger value="library">Library</TabsTrigger>
          <TabsTrigger value="facts">Facts</TabsTrigger>
          <TabsTrigger value="sources">Sources</TabsTrigger>
        </TabsList>
        <TabsContent value={tab} className="space-y-3">
          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No entries in <code className="text-xs">{tab}</code> yet. Approved answers from RFP
              work will appear here when answers are approved in an RFP workspace.
            </p>
          ) : (
            rows.map((row) => (
              <Card key={row.id}>
                <CardHeader>
                  <CardTitle className="text-base">
                    {row.title ?? row.q ?? row.id}
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  {row.a ?? row.text ?? '—'}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}