import { layoutRem, remToPx } from '@/lib/rem'

export type FabPlacement = {
  bottomPx: number
  rightPx: number
  isCustom: boolean
}

export type FabSafeArea = {
  left: number
  top: number
  right: number
  bottom: number
}

const FAB_STORAGE_VERSION = 1

const SIDEBAR_SELECTOR = '[data-app-chrome-sidebar]'
const HEADER_SELECTOR = '[data-app-chrome-header]'

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

export function isFabMobileViewport(width = window.innerWidth): boolean {
  return width < remToPx(layoutRem.mobileBreakpoint)
}

export function measureFabSafeArea(): FabSafeArea {
  const viewportWidth = window.innerWidth
  const viewportHeight = window.innerHeight
  let left = 0
  let top = 0
  const mobile = isFabMobileViewport(viewportWidth)

  if (!mobile) {
    const sidebarRoot = document.querySelector(SIDEBAR_SELECTOR)
    if (sidebarRoot instanceof HTMLElement) {
      const rect = sidebarRoot.getBoundingClientRect()
      if (rect.width > 0) left = rect.right
    } else {
      left = remToPx(layoutRem.fabFallbackSidebar)
    }
  }

  const header = document.querySelector(HEADER_SELECTOR)
  if (header instanceof HTMLElement) {
    top = header.getBoundingClientRect().bottom
  }

  return { left, top, right: viewportWidth, bottom: viewportHeight }
}

export function getDefaultFabPlacement(): FabPlacement {
  const inset = remToPx(layoutRem.fabBaseInset)
  return { bottomPx: inset, rightPx: inset, isCustom: false }
}

export function clampFabPlacement(
  placement: FabPlacement,
  anchorWidth: number,
  anchorHeight: number,
  safeArea: FabSafeArea,
): FabPlacement {
  const minBottom = remToPx(layoutRem.fabVisualOutset)
  const minRight = remToPx(layoutRem.fabBaseInset)
  const minLeft = safeArea.left + remToPx(layoutRem.fabBaseInset)
  const minTop = safeArea.top + remToPx(layoutRem.fabBaseInset)

  const maxRight = safeArea.right - anchorWidth - minLeft
  const maxBottom = Math.min(
    safeArea.bottom - anchorHeight - remToPx(layoutRem.fabBaseInset),
    safeArea.bottom - anchorHeight - minTop,
  )

  return {
    ...placement,
    bottomPx: clamp(placement.bottomPx, minBottom, Math.max(minBottom, maxBottom)),
    rightPx: clamp(placement.rightPx, minRight, Math.max(minRight, maxRight)),
  }
}

export function fabPlacementFromAnchorRect(
  rect: DOMRect,
  anchorWidth: number,
  anchorHeight: number,
  safeArea = measureFabSafeArea(),
): FabPlacement {
  return clampFabPlacement(
    {
      bottomPx: safeArea.bottom - rect.bottom,
      rightPx: safeArea.right - rect.right,
      isCustom: true,
    },
    anchorWidth,
    anchorHeight,
    safeArea,
  )
}

function storageKey(userId: string) {
  return `rfp-fab-placement:v${FAB_STORAGE_VERSION}:${userId || 'default'}`
}

export function loadFabPlacement(
  userId: string,
  anchorSize: number,
  safeArea = measureFabSafeArea(),
): FabPlacement | null {
  try {
    const raw = localStorage.getItem(storageKey(userId))
    if (!raw) return null
    const parsed = JSON.parse(raw) as { bottomPx: number; rightPx: number }
    if (!Number.isFinite(parsed.bottomPx) || !Number.isFinite(parsed.rightPx)) return null
    return clampFabPlacement(
      { bottomPx: parsed.bottomPx, rightPx: parsed.rightPx, isCustom: true },
      anchorSize,
      anchorSize,
      safeArea,
    )
  } catch {
    return null
  }
}

export function saveFabPlacement(userId: string, placement: FabPlacement) {
  if (!placement.isCustom) return
  try {
    localStorage.setItem(
      storageKey(userId),
      JSON.stringify({ bottomPx: placement.bottomPx, rightPx: placement.rightPx }),
    )
  } catch {
    // private mode / quota
  }
}

export function clampMenuPosition(
  clientX: number,
  clientY: number,
  menuWidth: number,
  menuHeight: number,
) {
  const pad = remToPx(0.5)
  const maxX = window.innerWidth - menuWidth - pad
  const maxY = window.innerHeight - menuHeight - pad
  return {
    left: clamp(clientX, pad, Math.max(pad, maxX)),
    top: clamp(clientY, pad, Math.max(pad, maxY)),
  }
}

function fabBaseInsetPx() {
  return remToPx(layoutRem.fabBaseInset)
}

function clampShellInsets(
  insets: Pick<FabPlacement, 'bottomPx' | 'rightPx'>,
  shellWidth: number,
  shellHeight: number,
  safeArea: FabSafeArea,
): Pick<FabPlacement, 'bottomPx' | 'rightPx'> {
  const base = fabBaseInsetPx()
  const minLeft = safeArea.left + base
  const minTop = safeArea.top + base
  const maxRight = safeArea.right - shellWidth - minLeft
  const maxBottom = Math.min(
    safeArea.bottom - shellHeight - base,
    safeArea.bottom - shellHeight - minTop,
  )

  return {
    bottomPx: clamp(insets.bottomPx, base, Math.max(base, maxBottom)),
    rightPx: clamp(insets.rightPx, base, Math.max(base, maxRight)),
  }
}

/** Align chat panel insets with the FAB anchor (service-buddha pattern). */
export function computeShellPlacement(
  fabPlacement: FabPlacement,
  shellWidth: number,
  shellHeight: number,
  safeArea: FabSafeArea,
): Pick<FabPlacement, 'bottomPx' | 'rightPx'> {
  const base = fabBaseInsetPx()

  if (!fabPlacement.isCustom) {
    return clampShellInsets(
      { bottomPx: base, rightPx: base },
      shellWidth,
      shellHeight,
      safeArea,
    )
  }

  let bottomPx = fabPlacement.bottomPx
  let rightPx = fabPlacement.rightPx

  const shellTop = safeArea.bottom - bottomPx - shellHeight
  if (shellTop < safeArea.top + base) {
    bottomPx = safeArea.bottom - shellHeight - base
  }

  const shellLeft = safeArea.right - rightPx - shellWidth
  if (shellLeft < safeArea.left + base) {
    rightPx = safeArea.right - shellWidth - base
  }

  return clampShellInsets({ bottomPx, rightPx }, shellWidth, shellHeight, safeArea)
}

export function resolveFloatingShellSize(
  preferredWidth: number,
  preferredHeight: number,
  safeArea: FabSafeArea,
  minWidth = 280,
  minHeight = 360,
): { width: number; height: number } {
  const base = fabBaseInsetPx()
  const availableWidth = Math.max(0, safeArea.right - safeArea.left - base * 2)
  const availableHeight = Math.max(0, safeArea.bottom - safeArea.top - base * 2)

  const effectiveMinWidth = Math.min(minWidth, availableWidth || minWidth)
  const effectiveMinHeight = Math.min(minHeight, availableHeight || minHeight)

  return {
    width: clamp(preferredWidth, effectiveMinWidth, Math.max(effectiveMinWidth, availableWidth)),
    height: clamp(
      preferredHeight,
      effectiveMinHeight,
      Math.max(effectiveMinHeight, availableHeight),
    ),
  }
}

/** Panel sits above the FAB blob, sharing horizontal anchor. */
export function computePanelPlacement(
  fabPlacement: FabPlacement,
  shellWidth: number,
  shellHeight: number,
  safeArea: FabSafeArea,
  blobSizePx: number,
  gapPx = remToPx(0.5),
): Pick<FabPlacement, 'bottomPx' | 'rightPx'> {
  const aligned = computeShellPlacement(fabPlacement, shellWidth, shellHeight, safeArea)
  return clampShellInsets(
    {
      bottomPx: aligned.bottomPx + blobSizePx + gapPx,
      rightPx: aligned.rightPx,
    },
    shellWidth,
    shellHeight,
    safeArea,
  )
}