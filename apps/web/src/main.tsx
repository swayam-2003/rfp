import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from '@/App'
import { AuthProvider } from '@/context/auth-context'
import { ThemeProvider } from '@/context/theme-context'
import { Toaster } from '@/components/ui/toast'
import '@/index.css'

if (import.meta.env.DEV) {
  fetch('/fonts/SF-Pro-Text-Regular.woff2', { method: 'HEAD' })
    .then((r) => {
      if (!r.ok) {
        console.info(
          '[RFP Studio] SF Pro webfonts not found. Export woff2 to assets/fonts/web and run pnpm fonts:sync.',
        )
      }
    })
    .catch(() => {
      /* ignore */
    })
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (failureCount, error) => {
        const status =
          error && typeof error === 'object' && 'status' in error
            ? (error as { status: number }).status
            : 0
        if (status === 401 || status === 403 || status === 404) return false
        return failureCount < 2
      },
    },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <App />
          <Toaster richColors position="top-right" />
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  </StrictMode>,
)