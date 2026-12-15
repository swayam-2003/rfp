import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useLocation, useNavigate } from 'react-router'
import { toast } from '@/components/ui/toast'
import { ScreenTourOverlay } from '@/features/screen-tour/ScreenTourOverlay'
import {
  SCREEN_TOURS,
  isKnownScreenTour,
  type ScreenTourStep,
} from '@/features/screen-tour/screen-tours'
import { useLiveDocumentCollection } from '@/hooks/use-live-document-collection'
import type { WorkspaceRfp } from '@/lib/workspace/rfp-types'
import { tourKeyFromPath } from '@/lib/screen-tour-routes'
import {
  ScreenTourContext,
  type ScreenTourContextValue,
} from '@/context/screen-tour-context-value'

const WORKSPACE_STEPS = new Set(['qualify', 'answer', 'review', 'export', 'emails'])

function tourStepsForKey(key: string): ScreenTourStep[] {
  return SCREEN_TOURS[key] ?? []
}

export function ScreenTourProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { data: rfps = [] } = useLiveDocumentCollection<WorkspaceRfp>('rfps')
  const [steps, setSteps] = useState<ScreenTourStep[]>([])
  const [stepIndex, setStepIndex] = useState(0)
  const [activeTourKey, setActiveTourKey] = useState<string | null>(null)
  const [pendingTourKey, setPendingTourKey] = useState<string | null>(null)

  const endTour = useCallback(() => {
    setSteps([])
    setStepIndex(0)
    setActiveTourKey(null)
    setPendingTourKey(null)
  }, [])

  const stepElement = useCallback((selector: string) => {
    for (const part of selector.split(',').map((s) => s.trim())) {
      const el = document.querySelector(part)
      if (el) return el
    }
    return null
  }, [])

  const beginTour = useCallback((key: string) => {
    if (!isKnownScreenTour(key)) {
      toast.error('No guided tour is available for this page yet.')
      return false
    }
    const all = tourStepsForKey(key)
    if (!all.length) {
      toast.error('No tour is defined for this screen yet.')
      return false
    }
    setActiveTourKey(key)
    setSteps(all)
    setStepIndex(0)
    return true
  }, [])

  const beginTourWithRetry = useCallback(
    (key: string, attempt = 0) => {
      const all = tourStepsForKey(key)
      if (!isKnownScreenTour(key) || !all.length) {
        if (attempt >= 25) {
          toast.error('No guided tour is available for this page yet.')
        } else {
          window.setTimeout(() => beginTourWithRetry(key, attempt + 1), 200)
        }
        return
      }
      const firstTarget = stepElement(all[0].selector)
      if (!firstTarget && attempt < 30) {
        window.setTimeout(() => beginTourWithRetry(key, attempt + 1), 200)
        return
      }
      if (!firstTarget) {
        toast.error(
          'Could not highlight this screen yet — wait for the page to finish loading, then try again.',
        )
        return
      }
      beginTour(key)
    },
    [beginTour, stepElement],
  )

  const startTour = useCallback(
    (tourKey?: string) => {
      const key = tourKey ?? tourKeyFromPath(location.pathname)
      window.setTimeout(() => beginTourWithRetry(key), tourKey ? 150 : 80)
    },
    [beginTourWithRetry, location.pathname],
  )

  const showMeOnScreen = useCallback(
    (tourKey: string) => {
      if (WORKSPACE_STEPS.has(tourKey)) {
        const candidate =
          rfps.find((r) => r.kind !== 'authored' && r.stage !== 'No Go') ?? rfps[0]
        if (!candidate) {
          toast.error('Open or create an RFP first — use Home → Try sample RFP.')
          setPendingTourKey(null)
          navigate('/')
          window.setTimeout(() => beginTourWithRetry('home'), 300)
          return
        }
        setPendingTourKey(tourKey)
        void navigate(`/rfps/${candidate.id}/workspace/${tourKey}`, { replace: false })
        return
      }
      const routes: Record<string, string> = {
        home: '/',
        rfps: '/rfps',
        knowledge: '/knowledge',
        assignments: '/assignments',
      }
      const path = routes[tourKey] ?? '/'
      if (path !== location.pathname) {
        setPendingTourKey(tourKey)
        navigate(path)
      } else {
        startTour(tourKey)
      }
    },
    [beginTourWithRetry, location.pathname, navigate, rfps, startTour],
  )

  useEffect(() => {
    if (!pendingTourKey) return
    const ready = WORKSPACE_STEPS.has(pendingTourKey)
      ? new RegExp(`/workspace/${pendingTourKey}(?:/|$)`).test(location.pathname)
      : tourKeyFromPath(location.pathname) === pendingTourKey
    if (!ready) return
    const key = pendingTourKey
    setPendingTourKey(null)
    const timer = window.setTimeout(() => beginTourWithRetry(key), 150)
    return () => window.clearTimeout(timer)
  }, [pendingTourKey, location.pathname, beginTourWithRetry])

  const onNext = useCallback(() => {
    let next = stepIndex + 1
    while (next < steps.length && !stepElement(steps[next].selector)) {
      next += 1
    }
    if (next >= steps.length) {
      endTour()
      return
    }
    setStepIndex(next)
  }, [endTour, stepElement, stepIndex, steps])

  const value = useMemo(
    (): ScreenTourContextValue => ({
      startTour,
      showMeOnScreen,
      endTour,
      activeTourKey,
    }),
    [activeTourKey, endTour, showMeOnScreen, startTour],
  )

  return (
    <ScreenTourContext.Provider value={value}>
      {children}
      {steps.length > 0 ? (
        <ScreenTourOverlay
          steps={steps}
          stepIndex={stepIndex}
          onNext={onNext}
          onSkip={endTour}
        />
      ) : null}
    </ScreenTourContext.Provider>
  )
}