'use client'

import { motion } from 'motion/react'
import Link from 'next/link'
import { useT } from '@/i18n/provider'
import { isReady } from './pages'
import { SECTIONS, type Section } from './sections'
import { useSite } from './site-provider'

const LINKS = (Object.keys(SECTIONS) as Section[]).filter((s) => 'nav' in SECTIONS[s] && isReady(s))

export function MainNav({ current }: { current: Section }) {
  const t = useT()
  const { base } = useSite()
  return (
    <nav className="main-nav" aria-label={t('Main')}>
      {LINKS.map((section) => (
        <Link key={section} href={`${base}/${section}`} aria-current={section === current ? 'page' : undefined}>
          {section === current && <motion.i layoutId="main-nav" transition={{ type: 'spring', stiffness: 420, damping: 32 }} />}
          <span>{t(SECTIONS[section].title)}</span>
        </Link>
      ))}
    </nav>
  )
}
