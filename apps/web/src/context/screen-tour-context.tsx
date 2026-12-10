import { useContext } from 'react'
import {
  ScreenTourContext,
  type ScreenTourContextValue,
} from '@/context/screen-tour-context-value'

export type { ScreenTourContextValue } from '@/context/screen-tour-context-value'
export { ScreenTourProvider } from '@/context/screen-tour-provider'
export { tourKeyFromPath } from '@/lib/screen-tour-routes'

export function useOptionalScreenTour(): ScreenTourContextValue | null {
  return useContext(ScreenTourContext)
}

export function useScreenTour(): ScreenTourContextValue {
  const ctx = useOptionalScreenTour()
  if (!ctx) throw new Error('useScreenTour requires ScreenTourProvider')
  return ctx
}