import { Moon, Sun } from 'lucide-react'
import { useTheme } from '@/context/theme-context'
import { cn } from '@/lib/utils'
import './theme-toggle.css'

export function ThemeToggle({ className }: { className?: string }) {
  const { isDark, toggle } = useTheme()

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Light mode' : 'Dark mode'}
      onClick={toggle}
      className={cn('theme-toggle', isDark && 'theme-toggle--dark', className)}
    >
      <span className="theme-toggle__track" aria-hidden />
      <span className={cn('theme-toggle__thumb', isDark && 'theme-toggle__thumb--dark')}>
        <Sun className="theme-toggle__icon theme-toggle__icon--sun" strokeWidth={2.25} aria-hidden />
        <Moon className="theme-toggle__icon theme-toggle__icon--moon" strokeWidth={2.25} aria-hidden />
      </span>
    </button>
  )
}