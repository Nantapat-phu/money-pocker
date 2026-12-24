'use client'

import Link from 'next/link'
import { useT } from '@/i18n/provider'
import './footer.css'

/** The last line of every page. */
export function Footer() {
  const t = useT()
  return (
    <footer className="footer">
      <p className="footer-name">Money Pocker</p>
      <nav aria-label={t('About the site')}>
        <Link href="/privacy" prefetch={false}>{t('Privacy')}</Link>
        <Link href="/terms" prefetch={false}>{t('Terms')}</Link>
      </nav>
      <p className="sub">{t('Free to use')}</p>
    </footer>
  )
}
