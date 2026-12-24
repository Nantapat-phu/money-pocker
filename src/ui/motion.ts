// Movements shared by more than one place. Each one does nothing when the visitor asked for less motion.
export const isCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** A small hop: squash, jump, land. */
export function hop(element: HTMLElement, height: number) {
  if (isCalm()) return
  element.animate(
    [
      { transform: 'none' },
      { transform: 'scale(1.08, .87)', offset: 0.16 },
      { transform: `translateY(-${height}px) scale(.96, 1.05)`, offset: 0.46, easing: 'cubic-bezier(.5,0,.9,.6)' },
      { transform: 'scale(1.08, .9)', offset: 0.76 },
      { transform: 'scale(.99, 1.03)', offset: 0.88 },
      { transform: 'none' },
    ],
    { duration: 680, easing: 'cubic-bezier(.3,.7,.4,1)' },
  )
}

/** Throws coins up from a point. They fall and fade before `floor`. */
function throwCoins(x: number, y: number, count: number, floor = innerHeight) {
  if (isCalm()) return
  for (let i = 0; i < count; i++) {
    const coin = Object.assign(document.createElement('div'), { className: 'coin', textContent: '฿', ariaHidden: 'true', popover: 'manual' })
    document.body.append(coin)
    // above an open window too
    coin.showPopover?.()
    const angle = -Math.PI / 2 + (i / (count - 1 || 1) - 0.5) * 2.2
    const reach = 120 + ((i * 37) % 90)
    const side = Math.max(24 - x, Math.min(innerWidth - 24 - x, Math.cos(angle) * reach * 1.3)) / 1.3
    const up = Math.max(24 - y, Math.sin(angle) * reach * 1.25)
    const fall = Math.min(250, Math.max(40, floor - 22 - y))
    const size = 0.65 + ((i * 29) % 50) / 100
    const at = (dx: number, dy: number, turn: number, scale = size) => `translate(${x + dx}px, ${y + dy}px) scale(${scale}) rotateY(${turn}deg)`
    coin.animate(
      [
        { transform: at(0, 0, 0, 0.3), easing: 'cubic-bezier(.2,.8,.4,1)' },
        { transform: at(side * 0.7, up, 360), offset: 0.42, easing: 'cubic-bezier(.5,0,.9,.5)' },
        { transform: at(side * 1.25, fall * 0.86, 900), opacity: 1, offset: 0.9 },
        { transform: at(side * 1.3, fall, 1000), opacity: 0 },
      ],
      { duration: 1050 + i * 22, fill: 'both' },
    ).onfinish = () => coin.remove()
  }
}
/** Remembers where something is and answers with a throw from there. Ask before saving: the button is often gone after it. */
export function coinsFrom(element: Element) {
  const box = element.getBoundingClientRect()
  return (count: number) => throwCoins(box.left + box.width / 2, box.top + box.height / 3, count)
}

/** An angry Pocker stamps and shakes instead of jumping. */
export function stamp(element: HTMLElement) {
  if (isCalm()) return
  const lean = [-7, 7, -6, 5, -3].map((x, i) => ({ transform: `translateX(${x * 1.5}px) rotate(${x / 3}deg)`, offset: 0.36 + i * 0.12 }))
  element.animate([{ transform: 'none' }, { transform: 'translateY(-15px)', offset: 0.14, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: 'scale(1.07, .92)', offset: 0.24 }, ...lean, { transform: 'none' }], { duration: 760 })
}
