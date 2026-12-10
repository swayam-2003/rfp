import { isRouteErrorResponse, useRouteError, Link } from 'react-router'
import { Button } from '@/components/ui/button'

export function RouteErrorPage() {
  const error = useRouteError()
  const message = isRouteErrorResponse(error)
    ? error.statusText || error.data?.message
    : error instanceof Error
      ? error.message
      : 'Something went wrong'

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background p-8 text-center">
      <h1 className="text-lg font-semibold">Something went wrong</h1>
      <p className="max-w-md text-sm text-muted-foreground">{String(message)}</p>
      <Button type="button" asChild>
        <Link to="/">Back to home</Link>
      </Button>
    </div>
  )
}