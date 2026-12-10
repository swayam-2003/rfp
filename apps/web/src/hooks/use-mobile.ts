import { useEffect, useState } from 'react'

const MOBILE_QUERY = '(max-width: 48rem)'

export function useIsMobile() {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia(MOBILE_QUERY).matches
      : false,
  )

  useEffect(() => {
    const media = window.matchMedia(MOBILE_QUERY)
    const handler = () => setIsMobile(media.matches)
    handler()
    media.addEventListener('change', handler)
    return () => media.removeEventListener('change', handler)
  }, [])

  return isMobile
}