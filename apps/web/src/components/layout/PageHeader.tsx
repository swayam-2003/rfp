import type { ReactNode } from 'react'

type PageHeaderProps = {
  title: string
  description?: string
  actions?: ReactNode
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <header className="mb-8 pt-1">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-2">
          <h1 className="font-display text-[clamp(1.75rem,2.5vw,2.5rem)] font-semibold leading-[1.1] tracking-[-0.02em] text-ink">
            {title}
          </h1>
          {description ? (
            <p className="max-w-2xl text-[1.0625rem] leading-[1.47] tracking-[-0.01em] text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
        {actions ? (
          <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>
        ) : null}
      </div>
    </header>
  )
}