import { Outlet } from 'react-router'
import { useSearchShortcut } from '@/hooks/useSearchShortcut'
import { AssistantProvider } from '@/context/assistant-context'
import { SearchDialogProvider } from '@/context/search-dialog-context'
import { AssistantRoot } from '@/components/assistant/AssistantRoot'
import { GlobalSearchDialog } from '@/features/search/GlobalSearchDialog'
import { DashboardChrome } from '@/layouts/DashboardChrome'

function AppChrome() {
  useSearchShortcut()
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
    <SearchDialogProvider>
      <AssistantProvider>
        <AppChrome />
      </AssistantProvider>
    </SearchDialogProvider>
  )
}