import { createBrowserRouter, Navigate, RouterProvider } from 'react-router'
import { AppLayout } from '@/components/layout/AppLayout'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { LoginPage } from '@/pages/auth/LoginPage'
import { RegisterPage } from '@/pages/auth/RegisterPage'
import { DashboardPage } from '@/pages/dashboard/DashboardPage'
import { CategoryHubPage } from '@/pages/categories/CategoryHubPage'
import { RfpsListPage } from '@/pages/rfps/RfpsListPage'
import { RfpLibraryPage } from '@/pages/rfps/RfpLibraryPage'
import { RfpUploadPage } from '@/pages/rfps/RfpUploadPage'
import { RfpDetailPage } from '@/pages/rfps/RfpDetailPage'
import { KnowledgeHubPage } from '@/pages/knowledge/KnowledgeHubPage'
import { DocumentsPage } from '@/pages/documents/DocumentsPage'
import { SearchPage } from '@/pages/search/SearchPage'
import { PipelinePage } from '@/pages/pipeline/PipelinePage'
import { AssignmentsPage } from '@/pages/assignments/AssignmentsPage'
import { ReviewsPage } from '@/pages/reviews/ReviewsPage'
import { SettingsPage } from '@/pages/settings/SettingsPage'
import { SettingsAiPage } from '@/pages/settings/SettingsAiPage'
import { NotificationsPage } from '@/pages/notifications/NotificationsPage'
import { AssistantPage } from '@/pages/assistant/AssistantPage'

const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/register',
    element: <RegisterPage />,
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <DashboardPage /> },
          { path: 'categories', element: <CategoryHubPage /> },
          { path: 'rfps', element: <RfpsListPage /> },
          { path: 'rfps/library', element: <RfpLibraryPage /> },
          { path: 'rfps/upload', element: <RfpUploadPage /> },
          { path: 'rfps/:id', element: <RfpDetailPage /> },
          { path: 'knowledge', element: <KnowledgeHubPage /> },
          { path: 'documents', element: <DocumentsPage /> },
          { path: 'search', element: <SearchPage /> },
          { path: 'assistant', element: <AssistantPage /> },
          { path: 'pipeline', element: <PipelinePage /> },
          { path: 'assignments', element: <AssignmentsPage /> },
          { path: 'reviews', element: <ReviewsPage /> },
          { path: 'settings', element: <SettingsPage /> },
          { path: 'settings/ai', element: <SettingsAiPage /> },
          { path: 'notifications', element: <NotificationsPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])

export default function App() {
  return <RouterProvider router={router} />
}