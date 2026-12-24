import { useSyncExternalStore } from 'react'
import { isCalm } from './motion'

const watch = (changed: () => void) => {
  const query = matchMedia('(prefers-reduced-motion: reduce)')
  query.addEventListener('change', changed)
  return () => query.removeEventListener('change', changed)
}
/** Whether the visitor asked for less motion. The server does not know, so it draws the page for those who did not. */
export const useIsCalm = () => useSyncExternalStore(watch, isCalm, () => false)
