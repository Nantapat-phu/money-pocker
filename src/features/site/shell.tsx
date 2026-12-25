'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, type ReactNode } from 'react'
import { useT } from '@/i18n/provider'
import { Brand } from '@/ui/page/brand'
import { Footer } from '@/ui/page/footer'
import { Icon } from '@/ui/icon'
import { signIn } from '../auth/actions'
import { NoticeBar } from '../notices/notice-bar'
import { Bell } from '../notifications/bell'
import { MainNav } from './main-nav'
import { isReady } from './pages'
import { SECTIONS, type Section } from './sections'
import { useSite } from './site-provider'
import { TabBar } from './tab-bar'
import { UserMenu } from './user-menu'
import './shell.css'

/** The frame around every page: the bar on top, and the bar at the bottom on a phone. */
export function Shell({ children }: { children: ReactNode }) {
  const t = useT()
  const { base, mode, today } = useSite()
  const { section } = useParams<{ section: Section }>()
  const title = SECTIONS[section]?.title

  // the server names the page in English, this follows the chosen language
  useEffect(() => {
    if (title) document.title = `${t(title)} | Money Pocker`
  }, [t, title])

  return (
    <div className="page">
      <a className="skip-link" href="#content">{t('Skip to the content')}</a>
      {mode === 'demo' && (
        <div className="demo-bar on-dark">
          <p><strong>{t('You are in the demo.')}</strong> {t('Try anything. The data is made up and nothing is saved.')}</p>
          <form action={signIn}><button className="button">{t('Sign in with Google')}</button></form>
        </div>
      )}
      {mode === 'live' && <NoticeBar today={today} />}
      <header className="top-bar">
        <Link href={`${base}/overview`} className="top-brand" aria-label={t('Money Pocker, back to Overview')}><Brand /></Link>
        <MainNav current={section} />
        <div className="top-end">
          {isReady('add') && section !== 'add' && (
            <Link className="button is-primary top-add" href={`${base}/add`} prefetch aria-label={t('Add transaction')}>
              <Icon name="plus" /><span>{t('Add transaction')}</span>
            </Link>
          )}
          <Bell />
          <UserMenu section={section} />
        </div>
      </header>
      <main id="content" tabIndex={-1} key={section}>{children}</main>
      <Footer home={`${base}/overview`} />
      <TabBar current={section} />
    </div>
  )
}
