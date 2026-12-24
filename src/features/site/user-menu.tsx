'use client'

import Link from 'next/link'
import { useCallback, useRef, useState } from 'react'
import { useT } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { useDismiss } from '@/ui/use-dismiss'
import { signOut } from '../auth/actions'
import { isReady } from './pages'
import { useSite } from './site-provider'

/** Opens when it is pointed at, pressed, or reached with the keyboard. */
export function UserMenu() {
  const t = useT()
  const { base, mode, user, ledger } = useSite()
  const [isOpen, setOpen] = useState(false)
  const menu = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(isOpen, menu, close)
  const name = ledger.profile.display_name

  return (
    <div
      ref={menu}
      className={cx('user-menu', isOpen && 'is-open')}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && close()}
      onBlur={(e) => e.currentTarget.contains(e.relatedTarget) || close()}
    >
      <button type="button" aria-label={t('Your profile and settings')} aria-expanded={isOpen} onClick={() => setOpen(true)}>
        <span className="avatar" aria-hidden>{[...name][0]?.toUpperCase()}</span>
      </button>
      <div className="user-menu-list">
        <div>
          <p><strong>{name}</strong><br /><span className="sub note">{user.email}</span></p>
          {isReady('profile') && <Link href={`${base}/profile`} onClick={close}>{t('Profile')}</Link>}
          {isReady('settings') && <Link href={`${base}/settings`} onClick={close}>{t('Settings')}</Link>}
          {mode === 'demo' ? <Link href="/">{t('Leave demo')}</Link> : <form action={signOut}><button>{t('Sign out')}</button></form>}
        </div>
      </div>
    </div>
  )
}
