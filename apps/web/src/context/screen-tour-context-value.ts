import { createContext } from 'react'

export type ScreenTourContextValue = {
  startTour: (tourKey?: string) => void
  showMeOnScreen: (tourKey: string) => void
  endTour: () => void
  activeTourKey: string | null
}

/** Separate file so Vite HMR does not recreate the context identity on provider edits. */
export const ScreenTourContext = createContext<ScreenTourContextValue | null>(null)