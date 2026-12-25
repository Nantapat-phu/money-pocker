'use client'

import Link from 'next/link'
import { useT } from '@/i18n/provider'
import './footer.css'

/** The last line of every page. */
export function Footer({ home = '/overview' }: { home?: string }) {
  const t = useT()
  return (
    <footer className="footer">
      <Link href={home} className="footer-name" prefetch={false} aria-label={t('Money Pocker, back to Overview')}>Money Pocker</Link>
      <nav aria-label={t('About the site')}>
        <Link href="/privacy" prefetch={false}>{t('Privacy')}</Link>
        <Link href="/terms" prefetch={false}>{t('Terms')}</Link>
      </nav>
      <p className="sub">{t('Free to use')}</p>
    </footer>
  )
}
