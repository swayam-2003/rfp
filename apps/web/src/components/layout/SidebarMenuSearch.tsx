import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { sidebarMenuSearchClassName } from '@/lib/sidebar-nav-classes'

const ICON_STROKE = 2.25

type SidebarMenuSearchProps = {
  value: string
  onChange: (value: string) => void
  className?: string
}

export function SidebarMenuSearch({ value, onChange, className }: SidebarMenuSearchProps) {
  return (
    <div className={className ?? 'relative min-w-0 flex-1'}>
      <Search
        className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        strokeWidth={ICON_STROKE}
      />
      <Input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search menu…"
        className={sidebarMenuSearchClassName}
        autoComplete="off"
        aria-label="Filter navigation"
      />
    </div>
  )
}