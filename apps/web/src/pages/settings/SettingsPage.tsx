import { Link } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useStudioSession } from '@/context/studio-session-context'
import { AssignmentsSettingsPanel } from '@/features/settings/AssignmentsSettingsPanel'
import { CertificateAlertsPanel } from '@/features/settings/CertificateAlertsPanel'
import { GeneralSettingsPanel } from '@/features/settings/GeneralSettingsPanel'
import { RolesAccessPanel } from '@/features/settings/RolesAccessPanel'
import { WorkspaceBackupPanel } from '@/features/settings/WorkspaceBackupPanel'

export function SettingsPage() {
  const { roleLabel, isAdmin } = useStudioSession()

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <PageHeader
        title="Settings"
        description={`You are signed in as ${roleLabel}. Only Admins can change these settings.`}
      />

      <Tabs defaultValue="general">
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="verticals">Verticals</TabsTrigger>
          <TabsTrigger value="assign">Assignments</TabsTrigger>
          <TabsTrigger value="certs">Certificate alerts</TabsTrigger>
          <TabsTrigger value="access">Roles and access</TabsTrigger>
          {isAdmin ? <TabsTrigger value="backup">Backup</TabsTrigger> : null}
        </TabsList>
        <div className="mt-2">
          <Link
            to="/settings/ai"
            className="text-sm text-primary hover:underline"
          >
            AI & models →
          </Link>
        </div>

        <TabsContent value="general" className="mt-4">
          <GeneralSettingsPanel />
        </TabsContent>
        <TabsContent value="verticals" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Verticals</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Vertical catalogues will land here. For now use Roles and access plus the
              People directory under Assignments.
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="assign" className="mt-4">
          <AssignmentsSettingsPanel />
        </TabsContent>
        <TabsContent value="certs" className="mt-4">
          <CertificateAlertsPanel />
        </TabsContent>
        <TabsContent value="access" className="mt-4">
          <RolesAccessPanel />
        </TabsContent>
        {isAdmin ? (
          <TabsContent value="backup" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Workspace backup</CardTitle>
              </CardHeader>
              <CardContent>
                <WorkspaceBackupPanel />
              </CardContent>
            </Card>
          </TabsContent>
        ) : null}
      </Tabs>
    </div>
  )
}
