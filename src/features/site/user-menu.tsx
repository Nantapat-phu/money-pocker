'use client'

import Link from 'next/link'
import { useCallback, useRef, useState } from 'react'
import { useT } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { useDismiss } from '@/ui/hooks/use-dismiss'
import { signOut } from '../auth/actions'
import { FeedbackDialog, NO_DRAFT } from '../feedback/feedback-dialog'
import { Avatar } from './avatar'
import { isReady } from './pages'
import type { Section } from './sections'
import { useSite } from './site-provider'

/** Opens when it is pointed at, pressed, or reached with the keyboard. */
export function UserMenu({ section }: { section: Section }) {
  const t = useT()
  const { base, mode, user, ledger } = useSite()
  const [isOpen, setOpen] = useState(false)
  const [isWriting, setWriting] = useState(false)
  /** What was typed is about one page, so it is empty again on the next. */
  const [typed, setTyped] = useState({ section, draft: NO_DRAFT })
  const menu = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(isOpen, menu, close)
  const name = ledger.profile.display_name

  return (
    <>
      <div
        ref={menu}
        className={cx('user-menu', isOpen && 'is-open')}
        onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(true)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && close()}
        onBlur={(e) => e.currentTarget.contains(e.relatedTarget) || close()}
      >
        <button type="button" aria-label={t('Your profile and settings')} aria-expanded={isOpen} onClick={() => setOpen(true)}>
          <Avatar />
        </button>
        <div className="user-menu-list">
          <div>
            <p><strong>{name}</strong><br /><span className="sub note">{user.email}</span></p>
            {isReady('profile') && <Link href={`${base}/profile`} prefetch onClick={close}>{t('Profile')}</Link>}
            {isReady('settings') && <Link href={`${base}/settings`} prefetch onClick={close}>{t('Settings')}</Link>}
            <button type="button" aria-haspopup="dialog" onClick={() => { close(); setWriting(true) }}>{t('Feedback')}</button>
            {mode === 'demo' ? <Link href="/">{t('Leave demo')}</Link> : <form action={signOut}><button>{t('Sign out')}</button></form>}
          </div>
        </div>
      </div>
      {isWriting && (
        <FeedbackDialog
          section={section}
          draft={typed.section === section ? typed.draft : NO_DRAFT}
          onDraft={(draft) => setTyped({ section, draft })}
          onClose={() => setWriting(false)}
        />
      )}
    </>
  )
}
