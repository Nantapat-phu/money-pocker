import type { MouseEvent } from 'react'
import { isCalm } from '@/ui/motion'

/** Goes to a place on this page that a link names with `#`. The focus goes there too, so a keyboard carries on from it. */
export function goToCard(event: MouseEvent<HTMLAnchorElement>) {
  const place = document.getElementById(event.currentTarget.hash.slice(1))
  if (!place) return
  event.preventDefault()
  // the content starts under the menu, and going to the top means all of it
  if (place.id === 'content') window.scrollTo({ top: 0, behavior: isCalm() ? 'auto' : 'smooth' })
  else place.scrollIntoView({ behavior: isCalm() ? 'auto' : 'smooth' })
  place.focus({ preventScroll: true })
}
