import { useEffect } from 'react'
import { useSearchDialog } from '@/context/search-dialog-context'

/** Global Ctrl/Cmd+K opens the search palette (service-buddha behavior). */
export function useSearchShortcut(enabled = true) {
  const { openSearch } = useSearchDialog()

  useEffect(() => {
    if (!enabled) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey)) return
      if (event.key.toLowerCase() !== 'k') return
      event.preventDefault()
      openSearch()
    }

    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [enabled, openSearch])
}