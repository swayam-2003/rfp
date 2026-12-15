import { Link } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useStudioSession } from '@/context/studio-session-context'
import { AssignmentsSettingsPanel } from '@/features/settings/AssignmentsSettingsPanel'
import { CertificateAlertsPanel } from '@/features/settings/CertificateAlertsPanel'
import { GeneralSettingsPanel } from '@/features/settings/GeneralSettingsPanel'
import { RolesAccessPanel } from '@/features/settings/RolesAccessPanel'
import { VerticalsSettingsPanel } from '@/features/settings/VerticalsSettingsPanel'
export function SettingsPage() {
  const { roleLabel } = useStudioSession()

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
          <VerticalsSettingsPanel />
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
      </Tabs>
    </div>
  )
}
