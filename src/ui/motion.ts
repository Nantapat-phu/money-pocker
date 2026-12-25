import { coinPath } from './page/coin-path'

// Movements shared by more than one place. Each one does nothing when the visitor asked for less motion.
export const isCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// a jump slows down on the way up and speeds up on the way down, both exactly as gravity does
const RISE = 'cubic-bezier(.33,.67,.67,1)'
const FALL = 'cubic-bezier(.33,0,.67,.33)'

/** A small hop: squash, jump, land. */
export function hop(element: HTMLElement, height: number) {
  if (isCalm()) return
  const at = (y: number, wide: number, tall: number) => `translateY(${y}px) scale(${wide}, ${tall})`
  element.animate(
    [
      { transform: at(0, 1, 1), easing: 'ease-out' },
      { transform: at(0, 1.07, 0.9), offset: 0.16, easing: RISE },
      { transform: at(-height, 0.98, 1.03), offset: 0.46, easing: FALL },
      { transform: at(0, 1, 1), offset: 0.76, easing: 'ease-out' },
      { transform: at(0, 1.05, 0.93), offset: 0.86, easing: 'ease-in-out' },
      { transform: at(0, 1, 1) },
    ],
    { duration: 620 },
  )
}

/** A light bounce that says "here it is", for something as large as a card. */
export function nudge(element: HTMLElement) {
  if (isCalm()) return
  element.animate(
    [
      { transform: 'translateY(0)', easing: RISE },
      { transform: 'translateY(-14px)', offset: 0.32, easing: FALL },
      { transform: 'translateY(0)', offset: 0.62, easing: RISE },
      { transform: 'translateY(-4px)', offset: 0.8, easing: FALL },
      { transform: 'translateY(0)' },
    ],
    { duration: 640, id: 'nudge' },
  )
}

/** Throws coins up from a point. They fall and fade before the bottom of the screen. */
function throwCoins(x: number, y: number, count: number) {
  if (isCalm()) return
  // one layer for all of them, above an open window too
  const layer = Object.assign(document.createElement('div'), { className: 'coins', ariaHidden: 'true', popover: 'manual' })
  const flights = Array.from({ length: count }, (_, i) => {
    const coin = Object.assign(document.createElement('div'), { className: 'coin', textContent: '฿' })
    layer.append(coin)
    const angle = -Math.PI / 2 + (i / (count - 1 || 1) - 0.5) * 2.2
    const reach = 120 + ((i * 37) % 90)
    const side = Math.max(24 - x, Math.min(innerWidth - 24 - x, Math.cos(angle) * reach * 1.6))
    const rise = Math.max(24, Math.min(y - 24, -Math.sin(angle) * reach * 1.25))
    const drop = Math.max(40, Math.min(250, innerHeight - 22 - y))
    const size = 0.65 + ((i * 29) % 50) / 100
    return { coin, size, ...coinPath({ side, rise, drop }) }
  })
  document.body.append(layer)
  layer.showPopover?.()
  const landed = flights.map(({ coin, size, duration, points }) =>
    coin.animate(
      points.map((point, i) => {
        const part = i / (points.length - 1)
        return {
          transform: `translate(${x + point.x}px, ${y + point.y}px) scale(${size * Math.min(1, 0.4 + part * 6)}) rotateY(${part * 900}deg)`,
          opacity: Math.min(1, (1 - part) * 6),
        }
      }),
      { duration, fill: 'forwards' },
    ).finished,
  )
  Promise.allSettled(landed).then(() => layer.remove())
}
/** Remembers where something is and answers with a throw from there. Ask before saving: the button is often gone after it. */
export function coinsFrom(element: Element) {
  const box = element.getBoundingClientRect()
  return (count: number) => throwCoins(box.left + box.width / 2, box.top + box.height / 3, count)
}

/** An angry Pocker stamps and shakes instead of jumping. */
export function stamp(element: HTMLElement) {
  if (isCalm()) return
  const at = (x: number, y = 0, wide = 1, tall = 1) => `translate(${x}px, ${y}px) rotate(${x / 4.5}deg) scale(${wide}, ${tall})`
  const shakes = [-10, 9, -8, 6, -4, 2].map((x, i) => ({ transform: at(x), offset: 0.42 + i * 0.09, easing: 'ease-in-out' }))
  element.animate(
    [
      { transform: at(0), easing: RISE },
      { transform: at(0, -15), offset: 0.16, easing: FALL },
      { transform: at(0), offset: 0.28, easing: 'ease-out' },
      { transform: at(0, 0, 1.06, 0.93), offset: 0.34, easing: 'ease-in-out' },
      ...shakes,
      { transform: at(0) },
    ],
    { duration: 800 },
  )
}
