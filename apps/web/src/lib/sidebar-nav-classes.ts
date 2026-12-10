import type { ParentNavVariant } from '@/lib/nav-active'
import { cn } from '@/lib/utils'

/** Menu filter field — soft focus ring matched to sidebar accent, not global Input pill. */
export const sidebarMenuSearchClassName = cn(
  'h-9 w-full cursor-text rounded-lg border border-sidebar-border bg-sidebar-accent pl-9 text-sm font-medium text-foreground',
  'placeholder:text-muted-foreground shadow-none',
  'focus-visible:border-sidebar-accent-foreground/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-accent-foreground/20',
)

export function expandedNavParentRow(variant: ParentNavVariant) {
  return cn(
    'flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors',
    variant === 'active'
      ? 'bg-sidebar-accent text-sidebar-accent-foreground'
      : variant === 'section'
        ? 'text-foreground hover:bg-sidebar-accent/70'
        : 'text-foreground hover:bg-muted/50',
  )
}

export function expandedNavParentIcon(inSection: boolean, variant: ParentNavVariant) {
  return cn(
    'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors',
    variant === 'active'
      ? 'bg-[color-mix(in_srgb,var(--sidebar-accent-foreground)_12%,var(--sidebar-accent))] text-sidebar-accent-foreground'
      : inSection
        ? 'bg-sidebar-accent text-sidebar-accent-foreground'
        : 'bg-muted/50 text-muted-foreground',
  )
}

export function expandedNavChildRow(active: boolean) {
  return cn(
    'block cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors',
    active
      ? 'bg-sidebar-accent font-semibold text-sidebar-accent-foreground'
      : 'text-muted-foreground hover:bg-muted/40 hover:text-foreground',
  )
}

export function collapsedNavTile(active: boolean) {
  return cn(
    'flex h-14 w-14 flex-col items-center justify-center gap-1 rounded-xl transition-colors',
    active
      ? 'bg-sidebar-accent text-sidebar-accent-foreground shadow-sm'
      : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground',
  )
}

export function sidebarPinButtonClassName(pinned: boolean) {
  return cn(
    'h-9 w-9 shrink-0 cursor-pointer rounded-lg',
    pinned
      ? 'bg-sidebar-accent text-sidebar-accent-foreground'
      : 'text-muted-foreground hover:bg-muted',
  )
}