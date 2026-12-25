import { useMedia } from './use-media'

/** Whether the visitor asked for less motion. */
export const useIsCalm = () => useMedia('(prefers-reduced-motion: reduce)')
