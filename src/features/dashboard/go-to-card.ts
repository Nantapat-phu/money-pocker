import type { MouseEvent } from 'react'
import { isCalm, nudge } from '@/ui/motion'

/** Pictures in a row in which the page has not moved before it counts as arrived. */
const STILL = 6

/** Safari only learned `scrollend` lately, so this looks for itself. */
function whenStill(then: () => void) {
  let [last, still] = [scrollY, 0]
  const look = () => {
    still = scrollY === last ? still + 1 : 0
    last = scrollY
    if (still < STILL) requestAnimationFrame(look)
    else then()
  }
  requestAnimationFrame(look)
}

/** Goes to a place on this page that a link names with `#`. The focus goes there too, so a keyboard carries on from it. */
export function goToCard(event: MouseEvent<HTMLAnchorElement>) {
  const place = document.getElementById(event.currentTarget.hash.slice(1))
  if (!place) return
  event.preventDefault()
  // the content starts under the menu, and going to the top means all of it
  if (place.id === 'content') window.scrollTo({ top: 0, behavior: isCalm() ? 'auto' : 'smooth' })
  else {
    place.scrollIntoView({ behavior: isCalm() ? 'auto' : 'smooth' })
    // on a wide screen two cards stand side by side, or the page hardly moves
    whenStill(() => nudge(place))
  }
  place.focus({ preventScroll: true })
}
