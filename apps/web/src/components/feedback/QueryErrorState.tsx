import { AlertCircle, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getErrorMessage } from '@/lib/api-error'

type QueryErrorStateProps = {
  error: unknown
  title?: string
  onRetry?: () => void
  className?: string
}

export function QueryErrorState({
  error,
  title = 'Could not load data',
  onRetry,
  className,
}: QueryErrorStateProps) {
  const message = getErrorMessage(error)

  return (
    <div
      role="alert"
      className={className ?? 'rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-6 text-center'}
    >
      <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-destructive/10">
        <AlertCircle className="h-5 w-5 text-destructive" aria-hidden />
      </div>
      <p className="text-sm font-medium text-foreground">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{message}</p>
      {onRetry ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-4 cursor-pointer"
          onClick={onRetry}
        >
          <RefreshCw className="mr-2 h-3.5 w-3.5" aria-hidden />
          Retry
        </Button>
      ) : null}
    </div>
  )
}