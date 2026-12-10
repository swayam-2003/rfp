const ROUTE_TOUR: Array<{ match: RegExp; key: string }> = [
  { match: /^\/$/, key: 'home' },
  { match: /^\/rfps\/?$/, key: 'rfps' },
  { match: /^\/knowledge/, key: 'knowledge' },
  { match: /^\/assignments/, key: 'assignments' },
  { match: /\/workspace\/qualify/, key: 'qualify' },
  { match: /\/workspace\/answer/, key: 'answer' },
  { match: /\/workspace\/review/, key: 'review' },
  { match: /\/workspace\/export/, key: 'export' },
  { match: /\/workspace\/emails/, key: 'emails' },
]

export function tourKeyFromPath(pathname: string): string {
  for (const row of ROUTE_TOUR) {
    if (row.match.test(pathname)) return row.key
  }
  return 'home'
}