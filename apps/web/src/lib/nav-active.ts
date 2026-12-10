import type { NavItem } from '@/config/navigation'

export function isPathExact(pathname: string, href: string): boolean {
  return pathname === href
}

export function isPathUnder(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}

/** React Router `end` when sibling routes nest under this child href (e.g. `/rfps` vs `/rfps/library`). */
export function childLinkEnd(childHref: string, allChildHrefs: string[]): boolean {
  return allChildHrefs.some(
    (other) => other !== childHref && other.startsWith(`${childHref}/`),
  )
}

export function isChildPathActive(
  pathname: string,
  childHref: string,
  allChildHrefs: string[],
): boolean {
  if (childLinkEnd(childHref, allChildHrefs)) {
    return isPathExact(pathname, childHref)
  }
  return isPathUnder(pathname, childHref)
}

export function isNavSectionActive(item: NavItem, pathname: string): boolean {
  if (!item.children?.length) {
    return item.href === '/' ? pathname === '/' : isPathUnder(pathname, item.href)
  }

  const childHrefs = item.children.map((c) => c.href)
  if (childHrefs.some((href) => isChildPathActive(pathname, href, childHrefs))) {
    return true
  }
  if (isPathExact(pathname, item.href)) return true

  if (item.href !== '/' && pathname.startsWith(`${item.href}/`)) {
    const matchedChild = item.children.some((c) =>
      isChildPathActive(pathname, c.href, childHrefs),
    )
    if (!matchedChild) return true
  }

  return false
}

export type ParentNavVariant = 'idle' | 'active' | 'section'

export function parentNavVariant(item: NavItem, pathname: string): ParentNavVariant {
  if (!item.children?.length) {
    return isPathUnder(pathname, item.href) ? 'active' : 'idle'
  }

  const childHrefs = item.children.map((c) => c.href)
  const childActive = item.children.some((c) =>
    isChildPathActive(pathname, c.href, childHrefs),
  )
  if (childActive) return 'section'
  if (isPathExact(pathname, item.href)) return 'active'
  if (isNavSectionActive(item, pathname)) return 'section'
  return 'idle'
}