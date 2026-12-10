import { useEffect } from 'react'
import { useAssistant } from '@/context/assistant-context'

/** Ctrl/Cmd + / toggles Ask XpediOo (classic studio shortcut). */
export function useAssistantShortcut(enabled = true) {
  const { panelOpen, setPanelOpen, openAssistant } = useAssistant()

  useEffect(() => {
    if (!enabled) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey)) return
      if (event.key !== '/') return
      event.preventDefault()
      if (panelOpen) setPanelOpen(false)
      else openAssistant()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [enabled, openAssistant, panelOpen, setPanelOpen])
}