const COLLAPSED_KEY = 'rfp-sidebar-collapsed'
const PINNED_KEY = 'rfp-sidebar-pinned'

export function getSidebarCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === 'true'
  } catch {
    return false
  }
}

export function setSidebarCollapsed(collapsed: boolean) {
  try {
    localStorage.setItem(COLLAPSED_KEY, String(collapsed))
    window.dispatchEvent(new CustomEvent('sidebarStateChanged'))
  } catch {
    // ignore
  }
}

export function getSidebarPinned(): boolean {
  try {
    return localStorage.getItem(PINNED_KEY) === 'true'
  } catch {
    return false
  }
}

export function setSidebarPinned(pinned: boolean) {
  try {
    localStorage.setItem(PINNED_KEY, String(pinned))
    window.dispatchEvent(new CustomEvent('sidebarStateChanged'))
  } catch {
    // ignore
  }
}