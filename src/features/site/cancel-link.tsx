import Link from 'next/link'
import { useT } from '@/i18n/provider'
import type { Section } from './sections'
import { useSite } from './site-provider'

// not in the types of TypeScript yet. Without it the link goes to `otherwise`.
type WithNavigation = { navigation?: { entries(): { url: string }[]; currentEntry: { index: number } } }

/** How many steps lead to the last page that is not this one. 0 when there is none. */
function stepsBack(): number {
  const { navigation } = window as WithNavigation
  if (!navigation) return 0
  const now = navigation.currentEntry.index
  const other = navigation.entries().slice(0, now).findLastIndex(({ url }) => new URL(url).pathname !== window.location.pathname)
  return other < 0 ? 0 : other - now
}

/** Leaves a page the way the visitor came in. Somebody who opened it directly goes to `otherwise`. */
export function CancelLink({ otherwise }: { otherwise: Section }) {
  const t = useT()
  const { base } = useSite()
  return (
    <Link
      className="button"
      href={`${base}/${otherwise}`}
      onClick={(e) => {
        const steps = stepsBack()
        if (e.metaKey || e.ctrlKey || e.shiftKey || !steps) return
        e.preventDefault()
        window.history.go(steps)
      }}
    >
      {t('Cancel')}
    </Link>
  )
}
