import { Outlet } from 'react-router'
import { useAssistantShortcut } from '@/hooks/useAssistantShortcut'
import { useSearchShortcut } from '@/hooks/useSearchShortcut'
import { ScreenTourProvider } from '@/context/screen-tour-context'
import { AssistantProvider } from '@/context/assistant-context'
import { SearchDialogProvider } from '@/context/search-dialog-context'
import { StudioSessionProvider } from '@/context/studio-session-context'
import { AssistantRoot } from '@/components/assistant/AssistantRoot'
import { GlobalSearchDialog } from '@/features/search/GlobalSearchDialog'
import { DashboardChrome } from '@/layouts/DashboardChrome'

function AppChrome() {
  useSearchShortcut()
  useAssistantShortcut()
  return (
    <>
      <DashboardChrome>
        <Outlet />
      </DashboardChrome>
      <GlobalSearchDialog />
      <AssistantRoot />
    </>
  )
}

export function AppLayout() {
  return (
    <ScreenTourProvider>
      <SearchDialogProvider>
        <AssistantProvider>
          <StudioSessionProvider>
            <AppChrome />
          </StudioSessionProvider>
        </AssistantProvider>
      </SearchDialogProvider>
    </ScreenTourProvider>
  )
}