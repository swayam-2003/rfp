import { Pin, PinOff, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { NavLink, useLocation } from 'react-router'
import { SidebarMenuSearch } from '@/components/layout/SidebarMenuSearch'
import { RecentRfpsSidebar } from '@/components/layout/RecentRfpsSidebar'
import { mainNav, type NavItem } from '@/config/navigation'
import { Button } from '@/components/ui/button'
import { useSearchDialog } from '@/context/search-dialog-context'
import { useOptionalStudioSession } from '@/context/studio-session-context'
import { childLinkEnd, isChildPathActive, parentNavVariant } from '@/lib/nav-active'
import {
  collapsedNavTile,
  expandedNavChildRow,
  expandedNavParentIcon,
  expandedNavParentRow,
  sidebarPinButtonClassName,
} from '@/lib/sidebar-nav-classes'
import { cn } from '@/lib/utils'

const ICON_STROKE = 2.25

export type SidebarProps = {
  drawerOpen: boolean
  isPinned?: boolean
  onTogglePin?: () => void
  onNavigate?: () => void
  showPin?: boolean
  overlayMode?: boolean
}

function stripLabel(title: string, shortTitle?: string) {
  return shortTitle ?? title
}

function navMatchesQuery(item: NavItem, q: string): boolean {
  if (!q) return true
  const needle = q.toLowerCase()
  if (item.title.toLowerCase().includes(needle)) return true
  if (item.shortTitle?.toLowerCase().includes(needle)) return true
  return (
    item.children?.some((c) => c.title.toLowerCase().includes(needle)) ?? false
  )
}

function childMatchesQuery(childTitle: string, q: string): boolean {
  if (!q) return true
  return childTitle.toLowerCase().includes(q.toLowerCase())
}

export function Sidebar({
  drawerOpen,
  isPinned = false,
  onTogglePin,
  onNavigate,
  showPin = true,
  overlayMode = false,
}: SidebarProps) {
  const [navQuery, setNavQuery] = useState('')
  const { openSearch } = useSearchDialog()
  const { pathname } = useLocation()
  const session = useOptionalStudioSession()

  const filteredNav = useMemo(() => {
    const q = navQuery.trim()
    return mainNav.filter((item) => {
      if (item.href === '/leadership' && session && !session.can('summary.view')) {
        return false
      }
      return navMatchesQuery(item, q)
    })
  }, [navQuery, session])

  if (overlayMode) {
    return (
      <aside className="flex h-full min-h-0 w-full flex-col bg-[var(--sidebar-background)]">
        <ExpandedNav
          filteredNav={filteredNav}
          navQuery={navQuery}
          setNavQuery={setNavQuery}
          onNavigate={onNavigate}
          pathname={pathname}
        />
      </aside>
    )
  }

  return (
    <aside className="flex h-full min-h-0 w-full min-w-0 flex-col bg-[var(--sidebar-background)]">
      <div
        className={cn(
          'shrink-0 overflow-hidden border-b border-sidebar-border/80 transition-[max-height,opacity] duration-300 ease-out',
          drawerOpen ? 'max-h-16 opacity-100' : 'max-h-0 opacity-0 border-b-0',
        )}
      >
        <div className="flex items-center gap-2 px-3 py-2.5">
          <SidebarMenuSearch value={navQuery} onChange={setNavQuery} />
          {showPin && onTogglePin ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={sidebarPinButtonClassName(isPinned)}
              onClick={onTogglePin}
              title={isPinned ? 'Unpin sidebar' : 'Pin sidebar'}
              aria-label={isPinned ? 'Unpin sidebar' : 'Pin sidebar'}
            >
              {isPinned ? (
                <PinOff className="h-4 w-4" strokeWidth={ICON_STROKE} />
              ) : (
                <Pin className="h-4 w-4" strokeWidth={ICON_STROKE} />
              )}
            </Button>
          ) : null}
        </div>
      </div>

      <div className="relative min-h-0 flex-1">
        <nav
          className={cn(
            'sidebar-nav-scroll absolute inset-0 flex flex-col gap-1 overflow-y-auto overflow-x-hidden overscroll-contain py-2 transition-opacity duration-200',
            drawerOpen ? 'pointer-events-none opacity-0' : 'opacity-100',
          )}
          aria-hidden={drawerOpen}
          aria-label="Icon navigation"
        >
          <CollapsedStrip
            items={filteredNav}
            onNavigate={onNavigate}
            openSearch={openSearch}
            pathname={pathname}
          />
        </nav>
        <nav
          className={cn(
            'sidebar-nav-scroll absolute inset-0 flex flex-col gap-0.5 overflow-y-auto overflow-x-hidden overscroll-contain px-2 py-2 transition-opacity duration-200',
            drawerOpen ? 'opacity-100' : 'pointer-events-none opacity-0',
          )}
          aria-hidden={!drawerOpen}
          aria-label="Main navigation"
        >
          {filteredNav.length === 0 ? (
            <p className="px-2 py-8 text-center text-xs font-medium text-muted-foreground">
              No menu items match your search.
            </p>
          ) : (
            <ExpandedNavList
              items={filteredNav}
              navQuery={navQuery}
              onNavigate={onNavigate}
              pathname={pathname}
            />
          )}
          {drawerOpen ? <RecentRfpsSidebar onNavigate={onNavigate} /> : null}
        </nav>
      </div>
    </aside>
  )
}

function CollapsedStrip({
  items,
  onNavigate,
  openSearch,
  pathname,
}: {
  items: NavItem[]
  onNavigate?: () => void
  openSearch: () => void
  pathname: string
}) {
  return (
    <>
      {items.map((item) => {
        const variant = parentNavVariant(item, pathname)
        const tileActive = variant !== 'idle'
        return (
          <div key={item.href} className="flex justify-center px-2 py-0.5">
            <NavLink
              to={item.href}
              onClick={onNavigate}
              end={item.href === '/' || Boolean(item.children?.length)}
              title={item.title}
              className={() => collapsedNavTile(tileActive)}
            >
              <item.icon className="h-5 w-5 shrink-0" strokeWidth={ICON_STROKE} aria-hidden />
              <span className="max-w-[3.25rem] text-center text-[length:var(--font-size-caption)] font-bold leading-[1.1] line-clamp-2">
                {stripLabel(item.title, item.shortTitle)}
              </span>
            </NavLink>
          </div>
        )
      })}
      <div className="flex justify-center px-2 pt-1">
        <button
          type="button"
          onClick={openSearch}
          className="flex h-14 w-14 flex-col items-center justify-center gap-1 rounded-xl text-muted-foreground transition-colors hover:bg-muted/70"
          title="Search (Ctrl+K)"
        >
          <Search className="h-5 w-5" strokeWidth={ICON_STROKE} />
          <span className="text-[length:var(--font-size-caption)] font-bold">Search</span>
        </button>
      </div>
    </>
  )
}

function ExpandedNavList({
  items,
  navQuery,
  onNavigate,
  pathname,
}: {
  items: NavItem[]
  navQuery: string
  onNavigate?: () => void
  pathname: string
}) {
  const q = navQuery.trim()

  return (
    <>
      {items.map((item) => {
        const variant = parentNavVariant(item, pathname)
        const childHrefs = item.children?.map((c) => c.href) ?? []
        const children = item.children?.filter((c) => childMatchesQuery(c.title, q)) ?? []
        const inSection = variant !== 'idle'

        return (
          <div key={item.href} className="flex flex-col gap-0.5">
            <NavLink
              to={item.href}
              onClick={onNavigate}
              end={item.href === '/' || Boolean(item.children?.length)}
              className={() => expandedNavParentRow(variant)}
            >
              <span className={expandedNavParentIcon(inSection, variant)}>
                <item.icon className="h-4 w-4" strokeWidth={ICON_STROKE} aria-hidden />
              </span>
              <span className="min-w-0 flex-1 truncate">{item.title}</span>
            </NavLink>
            {children.length > 0 ? (
              <ul className="flex flex-col gap-0.5 pb-1 pl-[3.25rem] pr-1">
                {children.map((child) => {
                  const childActive = isChildPathActive(pathname, child.href, childHrefs)
                  return (
                    <li key={child.href}>
                      <NavLink
                        to={child.href}
                        onClick={onNavigate}
                        end={childLinkEnd(child.href, childHrefs)}
                        className={() => expandedNavChildRow(childActive)}
                      >
                        {child.title}
                      </NavLink>
                    </li>
                  )
                })}
              </ul>
            ) : null}
          </div>
        )
      })}
    </>
  )
}

function ExpandedNav({
  filteredNav,
  navQuery,
  setNavQuery,
  onNavigate,
  pathname,
}: {
  filteredNav: NavItem[]
  navQuery: string
  setNavQuery: (v: string) => void
  onNavigate?: () => void
  pathname: string
}) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center gap-2 border-b border-sidebar-border px-3 py-2.5">
        <SidebarMenuSearch value={navQuery} onChange={setNavQuery} />
      </div>
      <nav className="sidebar-nav-scroll min-h-0 flex-1 overflow-y-auto px-2 py-2">
        <ExpandedNavList
          items={filteredNav}
          navQuery={navQuery}
          onNavigate={onNavigate}
          pathname={pathname}
        />
      </nav>
    </div>
  )
}