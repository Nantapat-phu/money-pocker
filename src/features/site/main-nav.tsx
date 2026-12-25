'use client'

import Link from 'next/link'
import { useT } from '@/i18n/provider'
import { useSlidingPill } from '@/ui/hooks/use-sliding-pill'
import { isReady } from './pages'
import { SECTIONS, type Section } from './sections'
import { useSite } from './site-provider'

const LINKS = (Object.keys(SECTIONS) as Section[]).filter((s) => 'nav' in SECTIONS[s] && isReady(s))

export function MainNav({ current }: { current: Section }) {
  const t = useT()
  const { base } = useSite()
  const row = useSlidingPill<HTMLElement>(current)
  return (
    <nav ref={row} className="main-nav" aria-label={t('Main')}>
      {LINKS.map((section) => (
        <Link key={section} href={`${base}/${section}`} prefetch aria-current={section === current ? 'page' : undefined}>
          {section === current && <i className="slides" />}
          <span>{t(SECTIONS[section].title)}</span>
        </Link>
      ))}
    </nav>
  )
}
