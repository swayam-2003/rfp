import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { Sidebar } from '@/components/layout/Sidebar'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { useIsMobile } from '@/hooks/use-mobile'
import {
  getSidebarCollapsed,
  getSidebarPinned,
  setSidebarCollapsed,
  setSidebarPinned,
} from '@/lib/sidebar-storage'
import { cn } from '@/lib/utils'

export type DashboardChromeProps = {
  children: ReactNode
  contentClassName?: string
  showFooter?: boolean
}

export function DashboardChrome({
  children,
  contentClassName,
  showFooter = true,
}: DashboardChromeProps) {
  const isMobile = useIsMobile()
  const { pathname } = useLocation()

  const [isPinned, setIsPinned] = useState(getSidebarPinned)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    const pinned = getSidebarPinned()
    if (pinned) return false
    return getSidebarCollapsed()
  })
  const [hoverDrawer, setHoverDrawer] = useState(false)
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const mobileOverlayChrome = isMobile
  const drawerOpen = !isSidebarCollapsed || isPinned || hoverDrawer
  const sidebarOverlayOpen = mobileOverlayChrome && !isSidebarCollapsed

  useEffect(() => {
    if (!mobileOverlayChrome) return
    setIsSidebarCollapsed(true)
    setHoverDrawer(false)
    if (isPinned) {
      setIsPinned(false)
      setSidebarPinned(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset mobile chrome once per route
  }, [mobileOverlayChrome, pathname])

  const persistCollapsed = useCallback((next: boolean) => {
    setIsSidebarCollapsed(next)
    setSidebarCollapsed(next)
  }, [])

  const toggleSidebar = useCallback(() => {
    if (mobileOverlayChrome) {
      persistCollapsed(!isSidebarCollapsed)
      return
    }
    if (isPinned) return
    persistCollapsed(!isSidebarCollapsed)
  }, [isPinned, isSidebarCollapsed, mobileOverlayChrome, persistCollapsed])

  const togglePin = useCallback(() => {
    const next = !isPinned
    setIsPinned(next)
    setSidebarPinned(next)
    if (next) {
      persistCollapsed(false)
    }
  }, [isPinned, persistCollapsed])

  const closeOverlay = useCallback(() => {
    if (!mobileOverlayChrome || isSidebarCollapsed) return
    persistCollapsed(true)
  }, [isSidebarCollapsed, mobileOverlayChrome, persistCollapsed])

  const dismissDrawer = useCallback(
    (target: EventTarget | null) => {
      if (mobileOverlayChrome || isPinned) return
      if (target instanceof Element && target.closest('[data-app-chrome-sidebar]')) {
        return
      }
      if (!isSidebarCollapsed) {
        persistCollapsed(true)
      }
      setHoverDrawer(false)
    },
    [isPinned, isSidebarCollapsed, mobileOverlayChrome, persistCollapsed],
  )

  const onSidebarEnter = useCallback(() => {
    if (mobileOverlayChrome || isPinned) return
    if (hoverTimer.current) clearTimeout(hoverTimer.current)
    setHoverDrawer(true)
  }, [isPinned, mobileOverlayChrome])

  const onSidebarLeave = useCallback(() => {
    if (mobileOverlayChrome || isPinned) return
    hoverTimer.current = setTimeout(() => setHoverDrawer(false), 220)
  }, [isPinned, mobileOverlayChrome])

  const desktopWidth = drawerOpen
    ? 'var(--sidebar-expanded-width)'
    : 'var(--sidebar-collapsed-width)'

  return (
    <div
      className="flex h-dvh max-h-dvh flex-col overflow-hidden overscroll-none bg-background"
      style={{ backgroundColor: 'var(--background)' }}
    >
      <Header
        onToggleSidebar={toggleSidebar}
        isSidebarCollapsed={!drawerOpen}
        compact={mobileOverlayChrome}
      />

      {mobileOverlayChrome ? (
        <div
          className="shrink-0"
          style={{
            height: 'calc(var(--app-header-h) + env(safe-area-inset-top, 0rem))',
          }}
          aria-hidden
        />
      ) : null}

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {!mobileOverlayChrome ? (
          <div
            data-app-chrome-sidebar
            className="hidden shrink-0 overflow-hidden transition-[width] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] md:block"
            style={{ width: desktopWidth }}
            onMouseEnter={onSidebarEnter}
            onMouseLeave={onSidebarLeave}
          >
            <Sidebar
              drawerOpen={drawerOpen}
              isPinned={isPinned}
              onTogglePin={togglePin}
              showPin
            />
          </div>
        ) : null}

        <div
          className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
          onClick={(e) => dismissDrawer(e.target)}
        >
          <div
            className={cn(
              'route-body min-h-0 flex-1 overflow-y-auto overflow-x-clip overscroll-y-contain px-4 py-6 md:px-8 md:py-8',
              contentClassName,
            )}
          >
            <div className="mx-auto w-full max-w-[var(--content-max-width)]">{children}</div>
          </div>
          {showFooter ? (
            <div className="shrink-0">
              <Footer />
            </div>
          ) : null}
        </div>
      </div>

      {mobileOverlayChrome ? (
        <Sheet open={sidebarOverlayOpen} onOpenChange={(open) => !open && closeOverlay()}>
          <SheetContent side="left" className="w-[min(18rem,85vw)] p-0">
            <Sidebar
              drawerOpen
              onNavigate={closeOverlay}
              showPin={false}
              overlayMode
            />
          </SheetContent>
        </Sheet>
      ) : null}
    </div>
  )
}