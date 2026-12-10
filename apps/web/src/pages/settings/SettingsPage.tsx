import { Link } from 'react-router'
import { Bot } from 'lucide-react'
import { useAssistant } from '@/context/assistant-context'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { WorkspaceBackupPanel } from '@/features/settings/WorkspaceBackupPanel'

export function SettingsPage() {
  const { fabVisible, setFabVisibleState, showFabAndOpen } = useAssistant()

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Settings"
        description="Organization profile, users, domains, and frameworks."
      />
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Bot className="h-4 w-4 text-primary" aria-hidden />
            Workspace assistant
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={() => showFabAndOpen()}>
            Open chatbot
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setFabVisibleState(!fabVisible)}
          >
            {fabVisible ? 'Hide floating button' : 'Show floating button'}
          </Button>
          <Button type="button" size="sm" variant="secondary" asChild>
            <Link to="/assistant">Assistant page</Link>
          </Button>
        </CardContent>
      </Card>

      <Tabs defaultValue="organization">
        <TabsList className="w-full flex-wrap justify-start">
          <TabsTrigger value="organization">Organization</TabsTrigger>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="domains">Domains</TabsTrigger>
          <TabsTrigger value="frameworks">Frameworks</TabsTrigger>
          <TabsTrigger value="backup">Backup</TabsTrigger>
          <TabsTrigger value="ai" className="cursor-pointer" asChild>
            <Link to="/settings/ai" className="inline-flex items-center justify-center">
              AI & models
            </Link>
          </TabsTrigger>
        </TabsList>
        <TabsContent value="backup">
          <Card>
            <CardHeader>
              <CardTitle>Workspace backup</CardTitle>
            </CardHeader>
            <CardContent>
              <WorkspaceBackupPanel />
            </CardContent>
          </Card>
        </TabsContent>
        {(['organization', 'users', 'domains', 'frameworks'] as const).map((tab) => (
          <TabsContent key={tab} value={tab}>
            <Card>
              <CardHeader>
                <CardTitle className="capitalize">{tab}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Input placeholder={`Configure ${tab}…`} />
                <Button>Save changes</Button>
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}