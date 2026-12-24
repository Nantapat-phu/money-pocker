import { useCallback, useSyncExternalStore } from 'react'

/** Whether a media query is true. The server cannot know, so it draws the page as if it is not. */
export function useMedia(text: string) {
  const watch = useCallback((changed: () => void) => {
    const query = matchMedia(text)
    query.addEventListener('change', changed)
    return () => query.removeEventListener('change', changed)
  }, [text])
  return useSyncExternalStore(watch, () => matchMedia(text).matches, () => false)
}
