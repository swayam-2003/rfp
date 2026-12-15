import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import type { ScreenTourStep } from './screen-tours'
import './screen-tour.css'

type Rect = { top: number; left: number; width: number; height: number }

export function ScreenTourOverlay({
  steps,
  stepIndex,
  onNext,
  onSkip,
}: {
  steps: ScreenTourStep[]
  stepIndex: number
  onNext: () => void
  onSkip: () => void
}) {
  const step = steps[stepIndex]
  const [hole, setHole] = useState<Rect | null>(null)
  const [tipPos, setTipPos] = useState<{ top: number; left: number }>({ top: 80, left: 24 })

  const resolveTarget = useCallback((selector: string) => {
    for (const part of selector.split(',').map((s) => s.trim())) {
      const el = document.querySelector(part)
      if (el) return el
    }
    return null
  }, [])

  const measure = useCallback(() => {
    if (!step) return null
    const el = resolveTarget(step.selector)
    if (!el) return null
    el.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    const r = el.getBoundingClientRect()
    const rect = {
      top: r.top - 6,
      left: r.left - 6,
      width: r.width + 12,
      height: r.height + 12,
    }
    setHole(rect)
    let top = r.bottom + 14
    if (top + 150 > window.innerHeight) {
      top = Math.max(10, r.top - 160)
    }
    const left = Math.min(Math.max(10, r.left), window.innerWidth - 320)
    setTipPos({ top, left })
    return el
  }, [resolveTarget, step])

  useLayoutEffect(() => {
    if (!step) return
    let cancelled = false
    let attempts = 0
    const tick = () => {
      if (cancelled) return
      const found = measure()
      if (found) return
      attempts += 1
      if (attempts < 24) {
        window.setTimeout(tick, 100)
        return
      }
      onNext()
    }
    tick()
    return () => {
      cancelled = true
    }
  }, [measure, onNext, step, stepIndex])

  useEffect(() => {
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
    return () => {
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
    }
  }, [measure])

  if (!step) return null

  return (
    <>
      {hole ? (
        <div
          className="tour-hole"
          style={{
            top: hole.top,
            left: hole.left,
            width: hole.width,
            height: hole.height,
          }}
        />
      ) : null}
      <div className="tour-tip" style={{ top: tipPos.top, left: tipPos.left }}>
        <div className="text-xs font-semibold text-muted-foreground">
          Step {stepIndex + 1} of {steps.length}
        </div>
        <div className="my-1.5 text-sm leading-relaxed">{step.text}</div>
        <div className="flex items-center justify-between gap-2">
          <Button type="button" variant="ghost" size="sm" className="h-8 px-2" onClick={onSkip}>
            Skip
          </Button>
          <Button type="button" size="sm" className="h-8" onClick={onNext}>
            {stepIndex + 1 < steps.length ? 'Next' : 'Done'}
          </Button>
        </div>
      </div>
    </>
  )
}