import { Bot, MessageSquare } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAssistant } from '@/context/assistant-context'
import { ASSISTANT_NAME } from '@/lib/assistant-brand'

export function AssistantPage() {
  const { fabVisible, setFabVisibleState, showFabAndOpen } = useAssistant()

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Assistant"
        description="Workspace chatbot (preview). History is stored on this device until the helpdesk API connects."
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Bot className="h-5 w-5 text-primary" strokeWidth={2.25} aria-hidden />
            {ASSISTANT_NAME}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-muted-foreground">
          <p>
            The floating assistant follows the service-buddha pattern: draggable-ready FAB, expandable
            panel, and chat history like Claude or ChatGPT. Right‑click the FAB to hide it; use
            global search for <strong className="text-foreground">Chatbot</strong> to bring it back.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => showFabAndOpen()}>
              <MessageSquare className="mr-2 h-4 w-4" aria-hidden />
              Open assistant
            </Button>
            {fabVisible ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => setFabVisibleState(false)}
              >
                Hide floating button
              </Button>
            ) : (
              <Button type="button" variant="secondary" onClick={() => setFabVisibleState(true)}>
                Show floating button
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}