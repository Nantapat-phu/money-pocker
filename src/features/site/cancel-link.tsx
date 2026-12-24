import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useT } from '@/i18n/provider'
import type { Section } from './sections'
import { useSite } from './site-provider'

// not in the types of TypeScript yet. Without it the link goes to `otherwise`.
type WithNavigation = { navigation?: { canGoBack: boolean } }

/** Leaves a page the way the visitor came in. Somebody who opened it directly goes to `otherwise`. */
export function CancelLink({ otherwise }: { otherwise: Section }) {
  const t = useT()
  const { base } = useSite()
  const router = useRouter()
  return (
    <Link
      className="button"
      href={`${base}/${otherwise}`}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || !(window as WithNavigation).navigation?.canGoBack) return
        e.preventDefault()
        router.back()
      }}
    >
      {t('Cancel')}
    </Link>
  )
}
