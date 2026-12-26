import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

const EDGE = 10

type Options = { height?: number; asWideAsButton?: boolean; /** Called when the panel can be seen, to put the focus in it. */ onOpen?: (panel: HTMLElement) => void }

/**
 * A panel that opens from a button. It is a browser popover: it lies above everything, also above a window,
 * closes on Escape or a press outside, and gives the focus back. This hook adds the place, next to the button.
 */
export function usePopover({ height = 340, asWideAsButton = false, onOpen }: Options = {}) {
  const id = useId()
  const button = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [isOpen, setOpen] = useState(false)
  const close = useCallback(() => panel.current?.hidePopover(), [])

  const place = useCallback(() => {
    if (!button.current || !panel.current) return
    const from = button.current.getBoundingClientRect()
    const [below, above] = [innerHeight - from.bottom - EDGE * 2, from.top - EDGE * 2]
    const isUp = below < height && above > below
    const isRight = from.left + from.width / 2 > innerWidth / 2
    // a panel with a width of its own can be too wide for the room on that side
    const mostAway = innerWidth - EDGE - (parseFloat(getComputedStyle(panel.current).width) || 0)
    const aside = Math.max(EDGE, Math.min(mostAway, isRight ? innerWidth - from.right : from.left))
    // it grows out of the middle of its button
    const middle = (isRight ? innerWidth - from.right : from.left) + from.width / 2 - aside
    Object.assign(panel.current.style, {
      inset: 'auto',
      transformOrigin: `${isRight ? `calc(100% - ${middle}px)` : `${middle}px`} ${isUp ? '100%' : '0%'}`,
      [isUp ? 'bottom' : 'top']: `${(isUp ? innerHeight - from.top : from.bottom) + 8}px`,
      [isRight ? 'right' : 'left']: `${aside}px`,
      maxHeight: `${Math.max(150, isUp ? above : below)}px`,
      ...(asWideAsButton && { minWidth: `${from.width}px` }),
    })
  }, [height, asWideAsButton])

  useEffect(() => {
    if (!isOpen) return
    const onScroll = (event: Event) => panel.current?.contains(event.target as Node) || place()
    addEventListener('scroll', onScroll, true)
    addEventListener('resize', place)
    return () => {
      removeEventListener('scroll', onScroll, true)
      removeEventListener('resize', place)
    }
  }, [isOpen, place])

  return {
    isOpen,
    close,
    buttonProps: { ref: button, type: 'button' as const, popoverTarget: id },
    panelProps: {
      ref: panel,
      id,
      popover: 'auto' as const,
      onBeforeToggle: (event: React.ToggleEvent) => {
        if (event.target !== event.currentTarget || event.newState !== 'open') return
        place()
        // the contents are there before the browser shows the panel, so it never opens empty
        flushSync(() => setOpen(true))
      },
      onToggle: (event: React.ToggleEvent) => {
        if (event.target !== event.currentTarget) return
        setOpen(event.newState === 'open')
        if (event.newState === 'open') onOpen?.(event.currentTarget as HTMLElement)
      },
    },
  }
}
