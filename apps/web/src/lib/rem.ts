/** Root font size for rem → px in layout math (DOM APIs use px). */
const FALLBACK_ROOT_PX = 16

export function rootFontSizePx(): number {
  if (typeof document === 'undefined') return FALLBACK_ROOT_PX
  const size = parseFloat(getComputedStyle(document.documentElement).fontSize)
  return Number.isFinite(size) ? size : FALLBACK_ROOT_PX
}

export function remToPx(rem: number): number {
  return rem * rootFontSizePx()
}

/** Layout constants in rem — multiply with `remToPx` when comparing to `getBoundingClientRect`. */
export const layoutRem = {
  fabBaseInset: 1.25,
  fabVisualOutset: 1,
  fabFallbackSidebar: 6,
  fabBlobSize: 3.5,
  mobileBreakpoint: 48,
  contentMax: 90,
} as const