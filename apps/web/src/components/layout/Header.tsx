import { Bell, CircleHelp, Menu, Plus, Sparkles } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ThemeToggle } from '@/components/theme/ThemeToggle'
import { GlobalSearchTrigger } from '@/features/search/GlobalSearchDialog'
import { useAuth } from '@/context/auth-context'
import { useAssistant } from '@/context/assistant-context'
import { useSearchDialog } from '@/context/search-dialog-context'
import { useOptionalStudioSession } from '@/context/studio-session-context'
import { cn } from '@/lib/utils'

type HeaderProps = {
  onToggleSidebar: () => void
  isSidebarCollapsed: boolean
  compact?: boolean
}

export function Header({
  onToggleSidebar,
  isSidebarCollapsed,
  compact,
}: HeaderProps) {
  const { user, logout } = useAuth()
  const { openSearch } = useSearchDialog()
  const { showFabAndOpen } = useAssistant()
  const session = useOptionalStudioSession()
  const canCreateRfp = session?.can('rfp.create') ?? true

  return (
    <header
      data-app-chrome-header
      className={cn(
        'min-w-0 shrink-0 border-b border-[var(--header-border)] bg-[var(--header-background)] text-[var(--header-foreground)]',
        compact
          ? 'fixed inset-x-0 top-0 z-[80] pt-[env(safe-area-inset-top,0rem)]'
          : 'sticky top-0 z-20',
      )}
    >
      <div
        className={cn(
          'grid min-h-[var(--app-header-h)] w-full items-center gap-2 overflow-hidden px-3 md:px-4 xl:px-6',
          compact
            ? 'grid-cols-[auto_1fr_auto] py-2'
            : 'grid-cols-[minmax(0,1fr)_minmax(0,min(28rem,42%))_auto] md:gap-3',
        )}
      >
        <div className="flex min-w-0 items-center gap-2 md:gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0 cursor-pointer rounded-md"
            aria-label={isSidebarCollapsed ? 'Open navigation' : 'Close navigation'}
            onClick={onToggleSidebar}
          >
            <Menu className="h-5 w-5" />
          </Button>

          <Link
            to="/"
            className="flex shrink-0 cursor-pointer items-center rounded-lg p-1 transition-colors hover:bg-muted/60"
            aria-label="Home"
          >
            <img
              src="/logo.svg"
              alt="Xpedioo"
              className={cn(
                'shrink-0 object-contain object-left',
                compact ? 'h-8 w-8' : 'h-10 w-auto max-w-[7.5rem]',
              )}
            />
          </Link>
        </div>

        {!compact ? (
          <div className="hidden min-w-0 justify-center md:flex">
            <GlobalSearchTrigger onOpen={openSearch} className="w-full max-w-md" />
          </div>
        ) : (
          <div className="min-w-0" aria-hidden />
        )}

        <div className="flex shrink-0 items-center justify-end gap-1 md:gap-2">
          {compact ? <GlobalSearchTrigger onOpen={openSearch} /> : null}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="cursor-pointer gap-1.5"
            asChild
          >
            <Link to="/help" title="Help: how the workspace works">
              <CircleHelp className="h-4 w-4 shrink-0" aria-hidden />
              <span className="hidden md:inline">Help</span>
            </Link>
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            id="askBtn"
            data-tour="ask-btn"
            className="cursor-pointer gap-1.5"
            onClick={() => showFabAndOpen()}
          >
            <Sparkles className="h-4 w-4 shrink-0" aria-hidden />
            <span className="hidden sm:inline">Ask XpediOo</span>
          </Button>
          {canCreateRfp ? (
            <Button
              type="button"
              variant="default"
              size="sm"
              id="newBtn"
              data-tour="header-new-rfp"
              className="cursor-pointer gap-1.5"
              asChild
            >
              <Link to="/#home-ingest">
                <Plus className="h-4 w-4 shrink-0" aria-hidden />
                <span className="hidden sm:inline">New RFP</span>
              </Link>
            </Button>
          ) : null}
          <ThemeToggle />
          <Button
            asChild
            variant="ghost"
            size="icon"
            className="cursor-pointer rounded-md"
            aria-label="Notifications"
          >
            <Link to="/notifications">
              <Bell className="h-4 w-4" />
            </Link>
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="max-w-[10rem] cursor-pointer truncate rounded-md font-medium"
              >
                {user?.name ?? 'Account'}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-48">
              <DropdownMenuLabel className="truncate font-normal text-muted-foreground">
                {user?.email}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/settings">Settings</Link>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={logout}>Sign out</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}