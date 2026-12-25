'use client'

import Link from 'next/link'
import { useState, useTransition } from 'react'
import { everyDay } from '@/domain/reports/report'
import { useI18n } from '@/i18n/provider'
import { Cards } from '@/ui/page/cards'
import { FormError } from '@/ui/controls/field'
import { ExportButton } from '../reports/export-button'
import { signOut } from '../auth/actions'
import { useSite } from '../site/site-provider'
import { deleteAccount } from './actions'
import { AboutYou } from './about-you'
import { PhotoCard } from './photo-card'
import './profile-page.css'

export function ProfilePage() {
  const { t } = useI18n()
  return (
    <>
      <header className="page-head"><div><h1>{t('Profile')}</h1><p>{t('Who you are and what you are saving for')}</p></div></header>
      <Cards>
        <PhotoCard />
        <AboutYou />
        <SignedIn />
        <DeleteAccount />
      </Cards>
    </>
  )
}

function SignedIn() {
  const { t } = useI18n()
  const { mode } = useSite()
  return (
    <section className="card is-roomy" style={{ '--span': 7 }}>
      <h2>{t('Signed in with Google')}</h2>
      <p className="sub">{t('There is no separate password for this app. To change your email or password, use your Google account.')}</p>
      <div className="card-end">
        {mode === 'demo' ? <Link className="button" href="/">{t('Leave demo')}</Link> : <form action={signOut}><button className="button">{t('Sign out')}</button></form>}
      </div>
    </section>
  )
}

function DeleteAccount() {
  const { t } = useI18n()
  const { mode, user, ledger, today } = useSite()
  const [isAsking, setAsking] = useState(false)
  const [message, setMessage] = useState('')
  const [isDeleting, startDeleting] = useTransition()
  const ask = (asking: boolean) => {
    setAsking(asking)
    setMessage('')
  }
  const remove = () => {
    if (mode === 'demo') {
      ask(false)
      return setMessage(t('This is a sample account, so nothing was deleted.'))
    }
    startDeleting(async () => {
      // leaves for Sign in when it worked
      await deleteAccount(user.id).catch((error) => {
        if (String(error?.digest).startsWith('NEXT_REDIRECT')) throw error
        setMessage(t('Not deleted. Check your connection and try again.'))
      })
    })
  }
  return (
    <section className="card is-roomy" style={{ '--span': 5 }}>
      <h2>{t('Delete account')}</h2>
      <p className="sub">{t('Removes your profile, accounts and every entry. This cannot be undone, so download a copy of your entries first.')}</p>
      <div className="card-end">
        <ExportButton label={t('Download a copy')} range={everyDay(ledger, today)} />
        <button type="button" className="button warns" aria-expanded={isAsking} disabled={isDeleting} onClick={() => ask(!isAsking)}>{t('Delete account')}</button>
      </div>
      {isAsking && (
        <div className="form delete-form" role="group" aria-label={t('Delete everything for good?')}>
          <p>{t('Delete everything for good?')}</p>
          <FormError>{message}</FormError>
          <div className="form-end">
            <button type="button" className="button" disabled={isDeleting} onClick={() => ask(false)} autoFocus>{t('Keep my account')}</button>
            <button type="button" className="button is-danger" disabled={isDeleting} onClick={remove}>{isDeleting ? t('Deleting…') : t('Yes, delete')}</button>
          </div>
        </div>
      )}
      <p className="note" role="status">{!isAsking && message}</p>
    </section>
  )
}
