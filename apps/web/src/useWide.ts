import { useEffect, useState } from 'react'

// True from 720px wide: the two-column layout. Matches the CSS breakpoint in ui.css.
export function useWide(query = '(min-width: 720px)'): boolean {
  const [wide, setWide] = useState(() => matchMedia(query).matches)
  useEffect(() => {
    const mq = matchMedia(query)
    const on = () => setWide(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [query])
  return wide
}
