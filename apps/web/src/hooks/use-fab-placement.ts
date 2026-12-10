import { useEffect, useState } from 'react'
import {
  clampFabPlacement,
  getDefaultFabPlacement,
  loadFabPlacement,
  measureFabSafeArea,
  type FabPlacement,
  type FabSafeArea,
} from '@/lib/fab-placement'

export function useFabPlacement(userId: string, blobSizePx: number) {
  const [safeArea, setSafeArea] = useState<FabSafeArea>(() =>
    typeof window !== 'undefined' ? measureFabSafeArea() : { left: 0, top: 0, right: 0, bottom: 0 },
  )
  const [placement, setPlacement] = useState<FabPlacement>(() => getDefaultFabPlacement())

  useEffect(() => {
    const nextSafe = measureFabSafeArea()
    setSafeArea(nextSafe)
  }, [userId])

  useEffect(() => {
    const safe = measureFabSafeArea()
    const stored = loadFabPlacement(userId, blobSizePx, safe) ?? getDefaultFabPlacement()
    setPlacement(stored)
    setSafeArea(safe)
  }, [userId, blobSizePx])

  useEffect(() => {
    function onResize() {
      const nextSafe = measureFabSafeArea()
      setSafeArea(nextSafe)
      setPlacement((prev) => clampFabPlacement(prev, blobSizePx, blobSizePx, nextSafe))
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [blobSizePx])

  return { placement, setPlacement, safeArea, setSafeArea }
}