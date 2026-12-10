import { LayoutGrid, List, Table2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

export type ViewMode = 'grid' | 'list' | 'table'

const MODES: { id: ViewMode; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'grid', label: 'Grid', icon: LayoutGrid },
  { id: 'list', label: 'List', icon: List },
  { id: 'table', label: 'Table', icon: Table2 },
]

export function readViewMode(storageKey: string, fallback: ViewMode = 'grid'): ViewMode {
  if (typeof window === 'undefined') return fallback
  const raw = localStorage.getItem(storageKey)
  if (raw === 'grid' || raw === 'list' || raw === 'table') return raw
  return fallback
}

export function writeViewMode(storageKey: string, mode: ViewMode) {
  localStorage.setItem(storageKey, mode)
}

type ViewModeToggleProps = {
  value: ViewMode
  onChange: (mode: ViewMode) => void
  className?: string
}

export function ViewModeToggle({ value, onChange, className }: ViewModeToggleProps) {
  return (
    <div
      className={cn('inline-flex rounded-lg border bg-muted/40 p-0.5', className)}
      role="group"
      aria-label="View mode"
    >
      {MODES.map(({ id, label, icon: Icon }) => (
        <Button
          key={id}
          type="button"
          variant={value === id ? 'secondary' : 'ghost'}
          size="sm"
          className="h-8 gap-1.5 px-2.5 cursor-pointer"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
        >
          <Icon className="h-4 w-4" strokeWidth={2.25} aria-hidden />
          <span className="hidden sm:inline">{label}</span>
        </Button>
      ))}
    </div>
  )
}