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
import { SCREEN_TOURS, type ScreenTourStep } from '@/features/screen-tour/screen-tours'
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

  const beginTour = useCallback((key: string) => {
    const all = tourStepsForKey(key)
    if (!all.length) {
      toast.error('No tour is defined for this screen yet.')
      return
    }
    const resolved = all.filter((step) => Boolean(document.querySelector(step.selector)))
    if (!resolved.length) {
      return false
    }
    setActiveTourKey(key)
    setSteps(resolved)
    setStepIndex(0)
    return true
  }, [])

  const beginTourWithRetry = useCallback(
    (key: string, attempt = 0) => {
      if (beginTour(key)) return
      if (attempt >= 25) {
        toast.error(
          'Could not start the tour — open an RFP workspace and try **Show me on screen** again.',
        )
        return
      }
      window.setTimeout(() => beginTourWithRetry(key, attempt + 1), 200)
    },
    [beginTour],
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
    const expected = WORKSPACE_STEPS.has(pendingTourKey)
      ? `/workspace/${pendingTourKey}`
      : null
    const ready = expected
      ? location.pathname.includes(expected)
      : tourKeyFromPath(location.pathname) === pendingTourKey
    if (!ready) return
    const key = pendingTourKey
    setPendingTourKey(null)
    const timer = window.setTimeout(() => beginTourWithRetry(key), 150)
    return () => window.clearTimeout(timer)
  }, [pendingTourKey, location.pathname, beginTourWithRetry])

  const onNext = useCallback(() => {
    let next = stepIndex + 1
    while (next < steps.length && !document.querySelector(steps[next].selector)) {
      next += 1
    }
    if (next >= steps.length) {
      endTour()
      return
    }
    setStepIndex(next)
  }, [endTour, stepIndex, steps])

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