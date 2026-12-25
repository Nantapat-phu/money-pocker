import { useEffect, type RefObject } from 'react'

/** Closes something that opened on top of the page: a press outside it, or Escape. */
export function useDismiss(isOpen: boolean, inside: RefObject<HTMLElement | null>, close: () => void) {
  useEffect(() => {
    if (!isOpen) return
    const onPress = (event: PointerEvent) => inside.current?.contains(event.target as Node) || close()
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      // one Escape closes one thing: a list open inside a window closes first
      event.stopPropagation()
      close()
      inside.current?.querySelector<HTMLElement>('[aria-expanded]')?.focus()
    }
    const element = inside.current
    document.addEventListener('pointerdown', onPress)
    element?.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPress)
      element?.removeEventListener('keydown', onKey)
    }
  }, [isOpen, inside, close])
}
