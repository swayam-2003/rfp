import { useCallback, useRef, type RefObject } from 'react'
import {
  clampFabPlacement,
  fabPlacementFromAnchorRect,
  measureFabSafeArea,
  saveFabPlacement,
  type FabPlacement,
  type FabSafeArea,
} from '@/lib/fab-placement'

const DRAG_THRESHOLD_PX = 5

type UseFabDragOptions = {
  anchorRef: RefObject<HTMLElement | null>
  setPlacement: (placement: FabPlacement) => void
  userId: string
  safeArea: FabSafeArea
  blobSizePx: number
  deferPreventDefault?: boolean
}

export function useFabDrag({
  anchorRef,
  setPlacement,
  userId,
  safeArea,
  blobSizePx,
  deferPreventDefault = false,
}: UseFabDragOptions) {
  const suppressClickRef = useRef(false)

  const startDrag = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (!deferPreventDefault) {
        event.preventDefault()
      }
      event.stopPropagation()

      const anchor = anchorRef.current
      if (!anchor) return

      const startX = event.clientX
      const startY = event.clientY
      const rect = anchor.getBoundingClientRect()
      const startBottom = safeArea.bottom - rect.bottom
      const startRight = safeArea.right - rect.right
      let dragged = false
      let prevented = !deferPreventDefault

      const onMove = (moveEvent: PointerEvent) => {
        const dx = moveEvent.clientX - startX
        const dy = moveEvent.clientY - startY
        if (Math.abs(dx) > DRAG_THRESHOLD_PX || Math.abs(dy) > DRAG_THRESHOLD_PX) {
          if (!dragged) {
            dragged = true
            if (!prevented) {
              moveEvent.preventDefault()
              prevented = true
            }
          }
        }
        if (!dragged && deferPreventDefault) return

        const liveSafeArea = measureFabSafeArea()
        const next = clampFabPlacement(
          { bottomPx: startBottom - dy, rightPx: startRight - dx, isCustom: true },
          blobSizePx,
          blobSizePx,
          liveSafeArea,
        )
        setPlacement(next)
      }

      const onUp = () => {
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onUp)
        if (!dragged) return

        const liveSafeArea = measureFabSafeArea()
        const final = fabPlacementFromAnchorRect(
          anchor.getBoundingClientRect(),
          blobSizePx,
          blobSizePx,
          liveSafeArea,
        )
        const saved = { ...final, isCustom: true as const }
        setPlacement(saved)
        saveFabPlacement(userId, saved)
        suppressClickRef.current = true
        window.setTimeout(() => {
          suppressClickRef.current = false
        }, 0)
      }

      window.addEventListener('pointermove', onMove, { passive: false })
      window.addEventListener('pointerup', onUp)
    },
    [anchorRef, blobSizePx, deferPreventDefault, safeArea.bottom, safeArea.right, setPlacement, userId],
  )

  return { startDrag, suppressClickRef }
}