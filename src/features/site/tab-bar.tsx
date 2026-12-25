'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useT } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { Icon } from '@/ui/icon'
import { useDismiss } from '@/ui/hooks/use-dismiss'
import { isReady } from './pages'
import { SECTIONS, type Section } from './sections'
import { useSite } from './site-provider'

const MORE = (['insights', 'accounts', 'upcoming', 'loans'] as const).filter(isReady)

/** The menu on a phone, within reach of a thumb. */
export function TabBar({ current }: { current: Section }) {
  const t = useT()
  const { base } = useSite()
  const [isOpen, setOpen] = useState(false)
  const bar = useRef<HTMLElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(isOpen, bar, close)
  // the links in the closed menu cannot do this themselves
  const { prefetch } = useRouter()
  useEffect(() => MORE.forEach((section) => prefetch(`${base}/${section}`, { kind: 'full' })), [prefetch, base])

  const tab = (section: 'overview' | 'transactions' | 'goals') =>
    isReady(section) && (
      <Link href={`${base}/${section}`} prefetch onClick={close} aria-current={section === current ? 'page' : undefined}>
        <Icon name={SECTIONS[section].icon} /><span>{t(SECTIONS[section].title)}</span>
      </Link>
    )
  return (
    <nav className="tab-bar" aria-label={t('Main')} ref={bar}>
      {tab('overview')}
      {tab('transactions')}
      {isReady('add') && <Link className="tab-add" href={`${base}/add`} prefetch onClick={close} aria-label={t('Add transaction')} aria-current={current === 'add' ? 'page' : undefined}><Icon name="plus" /></Link>}
      {tab('goals')}
      {MORE.length > 0 && (
        <button type="button" className={cx((MORE as readonly Section[]).includes(current) && 'is-current')} aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}>
          <Icon name="menu" /><span>{t('Menu')}</span>
        </button>
      )}
      {isOpen && (
        <>
          {/* it takes the press, so nothing under it is pressed as well */}
          <div className="tab-shade" onClick={close} />
          <div className="tab-more">
            {MORE.map((section) => <Link key={section} href={`${base}/${section}`} prefetch onClick={close} aria-current={section === current ? 'page' : undefined}>{t(SECTIONS[section].title)}</Link>)}
          </div>
        </>
      )}
    </nav>
  )
}
