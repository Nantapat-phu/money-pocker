import type { KeyboardEvent } from 'react'

/** Arrow keys, Home and End move between the buttons of a grid, such as days, hours or emoji. */
export function moveInGrid(event: KeyboardEvent<HTMLElement>, columns: number) {
  const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')]
  const at = buttons.indexOf(event.target as HTMLButtonElement)
  const to = { ArrowRight: at + 1, ArrowLeft: at - 1, ArrowDown: at + columns, ArrowUp: at - columns, Home: 0, End: buttons.length - 1 }[event.key]
  if (at < 0 || to === undefined) return
  event.preventDefault()
  buttons[to]?.focus()
}
