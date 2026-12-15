const TRANSITION_MS = 320

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function supportsViewTransition(): boolean {
  return typeof document.startViewTransition === 'function'
}

function updateDom(isDark: boolean) {
  const root = document.documentElement
  root.classList.toggle('dark', isDark)
  root.style.colorScheme = isDark ? 'dark' : 'light'
}

function applyWithViewTransition(isDark: boolean) {
  document.startViewTransition(() => updateDom(isDark))
}

function applyWithCssTransition(isDark: boolean) {
  const root = document.documentElement
  root.classList.add('theme-transition')
  requestAnimationFrame(() => {
    updateDom(isDark)
    window.setTimeout(() => root.classList.remove('theme-transition'), TRANSITION_MS)
  })
}

/** Apply light/dark on `<html>`. Skip animation on first paint / reduced motion. */
export function applyThemeClass(isDark: boolean, animate = true) {
  if (!animate || prefersReducedMotion()) {
    updateDom(isDark)
    return
  }
  if (supportsViewTransition()) {
    applyWithViewTransition(isDark)
    return
  }
  applyWithCssTransition(isDark)
}