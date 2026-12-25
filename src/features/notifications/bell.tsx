'use client'

import { AnimatePresence, motion } from 'motion/react'
import Link from 'next/link'
import { useMemo, useRef, useState } from 'react'
import { alertGroup, keyOf, newAlerts, partOfKey, type Alert } from '@/domain/reports/alerts'
import { useI18n } from '@/i18n/provider'
import { Icon } from '@/ui/icon'
import { usePopover } from '@/ui/hooks/use-popover'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'
import { alertText, GROUPS } from './alert-text'
import '@/ui/controls/picker.css'
import './bell.css'

/** What needs a look, on every page. It is worked out here, so it is right also when no mail could be sent. */
export function Bell() {
  const { t, tName, dates } = useI18n()
  const { base, ledger, today } = useSite()
  const { save, isSaving, problem } = useSave()
  const alerts = useMemo(() => newAlerts(ledger, today), [ledger, today])
  const [cleared, setCleared] = useState<Alert[]>([])
  const { buttonProps, panelProps, close, isOpen } = usePopover({ height: 420 })
  const title = useRef<HTMLHeadingElement>(null)

  const dismiss = async (chosen: Alert[], undo: Alert[]) => {
    if (!(await save('dismissAlerts', { alerts: chosen.map(partOfKey) }))) return
    setCleared(undo)
    // the pressed button is gone, and the focus must not go with it
    title.current?.focus()
  }
  const undo = async () => {
    if (!(await save('restoreAlerts', { alerts: cleared.map(partOfKey) }))) return
    setCleared([])
    title.current?.focus()
  }
  const refused = problem()

  return (
    <div className="bell">
      <button {...buttonProps} aria-label={alerts.length ? t('Notifications, {count} new', { count: alerts.length }) : t('Notifications')} aria-expanded={isOpen}>
        <Icon name="bell" />
        {alerts.length > 0 && <span className="bell-count" aria-hidden>{alerts.length}</span>}
      </button>
      <section {...panelProps} className="popover bell-panel" aria-label={t('Notifications')}>
        {isOpen && (
          <>
            <div className="row">
              <h2 ref={title} tabIndex={-1}>{t('Notifications')}</h2>
              {alerts.length > 0
                ? <button type="button" className="link-button" disabled={isSaving} onClick={() => dismiss(alerts, alerts)}>{t('Clear all')}</button>
                : cleared.length > 0 && <button type="button" className="link-button" disabled={isSaving} onClick={undo}>{t('Undo')}</button>}
            </div>
            {GROUPS.map(([group, name]) => {
              const own = alerts.filter((alert) => alertGroup(alert) === group)
              return (
                <AnimatePresence key={group}>
                  {own.length > 0 && (
                    <motion.div className="bell-group" exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                      <h3>{t(name)}</h3>
                      <ul>
                        <AnimatePresence>
                          {own.map((alert, i) => {
                            const { title, about, emoji, page } = alertText(alert, { t, tName, dates })
                            return (
                              <motion.li key={keyOf(alert)} initial={false} exit={{ x: 40, opacity: 0, transition: { duration: 0.2, delay: i * 0.04 } }}>
                                <span className={alert.topic === 'limit_over' ? 'emoji-dot is-hot' : 'emoji-dot'} aria-hidden>{emoji}</span>
                                <Link href={`${base}/${page}`} onClick={close}><b>{title}</b><small className="sub">{about}</small></Link>
                                <button type="button" aria-label={t('Dismiss: {name}', { name: title })} disabled={isSaving} onClick={() => dismiss([alert], [])}><Icon name="close" /></button>
                              </motion.li>
                            )
                          })}
                        </AnimatePresence>
                      </ul>
                    </motion.div>
                  )}
                </AnimatePresence>
              )
            })}
            {!alerts.length && <p className="sub bell-empty" role="status">{t('Nothing new. Alerts show here, and in your email once you turn that on in Settings.')}</p>}
            {refused && <p className="form-error" role="alert">{refused}</p>}
          </>
        )}
      </section>
    </div>
  )
}
