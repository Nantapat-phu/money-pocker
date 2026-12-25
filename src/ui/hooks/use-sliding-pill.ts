import { useLayoutEffect, useRef } from 'react'
import { isCalm } from '../motion'

/** The dark shape behind the chosen one of a row slides over from the one before. The row holds it as `i.slides` inside the choice. */
export function useSlidingPill<E extends HTMLElement>(chosen: unknown) {
  const row = useRef<E>(null)
  const was = useRef<HTMLElement | null>(null)
  useLayoutEffect(() => {
    const pill = row.current!.querySelector<HTMLElement>('i.slides')
    const from = was.current
    const to = pill?.parentElement ?? null
    was.current = to
    // moved by the browser on its own, so it stays smooth while the page below is still being drawn
    if (pill && from && to && from !== to && from.isConnected && !isCalm())
      pill.animate([{ transform: `translate(${from.offsetLeft - to.offsetLeft}px, ${from.offsetTop - to.offsetTop}px) scaleX(${from.offsetWidth / to.offsetWidth})` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.3,.9,.3,1)' })
  }, [chosen])
  return row
}
