'use client'

import { useState, type FormEvent, type ReactNode } from 'react'
import type { EmailInput } from '@/domain/commands/profile'
import { msg } from '@/domain/errors'
import type { Profile } from '@/domain/types'
import { useI18n } from '@/i18n/provider'
import { FormError } from '@/ui/controls/field'
import { coinsFrom } from '@/ui/motion'
import { Segmented } from '@/ui/controls/segmented'
import { TimeField } from '@/ui/controls/time-field'
import { useSite } from '../site/site-provider'
import { useDraft } from '../site/use-draft'

const EVERY = {
  daily: msg('What you spent and what is left, every day.'),
  weekly: msg('What you spent and what is left, at the end of each week.'),
  monthly: msg('What you spent and what is left, at the end of each month.'),
}
const BACKUP = new Map([
  [1, msg('An Excel file with every entry, at the start of each month.')],
  [3, msg('An Excel file with every entry, at the start of January, April, July and October.')],
  [6, msg('An Excel file with every entry, at the start of January and July.')],
])
const asForm = (p: Profile, language: string): EmailInput => ({
  // it follows the website until another one is chosen
  language: p.email_language ?? language, log: p.email_log_reminder, logAt: p.log_reminder_at.slice(0, 5), summary: p.email_summary, every: p.summary_every,
  summaryAt: p.summary_at.slice(0, 5), limits: p.email_limits, payments: p.email_payments, loans: p.email_loans, backup: p.backup_every,
}) // prettier-ignore

export function EmailAlerts({ languages }: { languages: readonly { value: 'en' | 'th'; label: string }[] }) {
  const { t, language } = useI18n()
  const { ledger, user } = useSite()
  const { form, changed, setChanged, change, submit, isSaving, isSaved, wrong, problem } = useDraft(asForm(ledger.profile, language))
  // the choice stays on the screen, grey, while the backup is off
  const [lastBackup, setLastBackup] = useState(form.backup || 1)
  const backupEvery = form.backup || lastBackup
  const chooseBackup = (every: number) => {
    setLastBackup(every)
    change({ backup: every })
  }
  const turn = (field: 'log' | 'summary' | 'limits' | 'payments' | 'loans', isOn: boolean) => {
    const next = { ...changed, [field]: isOn }
    // the box of a time goes grey with its alert, so a time that is not right could not be corrected
    if (!isOn && field === 'log') delete next.logAt
    if (!isOn && field === 'summary') delete next.summaryAt
    setChanged(next)
  }
  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const coins = coinsFrom(event.currentTarget.querySelector('.is-primary')!)
    if (await submit('saveEmailAlerts', { goBack: true })) coins(12)
  }
  const time = (field: 'logAt' | 'summaryAt', label: string, isOn: boolean) => (
    <div className="alert-time">
      <TimeField label={label} value={form[field]} onChange={(value) => change({ [field]: value })} disabled={!isOn} error={wrong(field)} errorId={`${field}-error`} />
      {wrong(field) && <small id={`${field}-error`} className="form-error">{wrong(field)}</small>}
    </div>
  )
  const alert = (field: 'log' | 'summary' | 'limits' | 'payments' | 'loans' | 'backup', title: string, text: string, more?: ReactNode, at?: ReactNode) => (
    <li>
      <input className="check" type="checkbox" id={`mail-${field}`} checked={Boolean(form[field])} onChange={(e) => (field === 'backup' ? change({ backup: e.target.checked ? lastBackup : 0 }) : turn(field, e.target.checked))} />
      <div className="main">
        <label htmlFor={`mail-${field}`}><b>{title}</b><span className="sub">{text}</span></label>
        {more}
      </div>
      {at}
    </li>
  )

  return (
    <form className="card is-roomy email-alerts" style={{ '--span': 7 }} onSubmit={send} noValidate>
      <h2>{t('Email alerts')}</h2>
      <p className="sub">{t('Sent to {email}, the Google address you sign in with.', { email: user.email })}</p>
      <div className="row alert-language">
        <div><h3>{t('Email language')}</h3><p className="sub">{t('Can differ from the website.')}</p></div>
        <Segmented label={t('Email language')} options={[...languages]} value={form.language as 'en' | 'th'} onChange={(value) => change({ language: value })} />
      </div>
      <ul className="lines">
        {alert('log', t('Remind me to log'), t('Only on days with nothing logged.'), null, time('logAt', t('Reminder time'), form.log))}
        {alert(
          'summary', t('Money summary'), t(EVERY[form.every as keyof typeof EVERY]),
          <Segmented
            label={t('How often')}
            disabled={!form.summary}
            value={form.every}
            onChange={(every) => change({ every })}
            options={[{ value: 'daily', label: t('Daily') }, { value: 'weekly', label: t('Weekly') }, { value: 'monthly', label: t('Monthly') }]}
          />,
          time('summaryAt', t('Summary time'), form.summary),
        )}
        {alert('limits', t('Close to a limit'), t('At 80% of a limit, and when the forecast passes it.'))}
        {alert('payments', t('Payment due soon'), t('Two days before a subscription, installment or card bill.'))}
        {alert('loans', t('Money to pay back'), t('On the day a loan is due, in both directions.'))}
        {alert(
          'backup', t('Backup file'), t(BACKUP.get(backupEvery)!),
          <Segmented
            label={t('How often a backup')}
            disabled={!form.backup}
            value={backupEvery}
            onChange={chooseBackup}
            options={[{ value: 1, label: t('Monthly') }, { value: 3, label: t('3 months') }, { value: 6, label: t('6 months') }]}
          />,
        )}
      </ul>
      <FormError>{problem('logAt', 'summaryAt')}</FormError>
      <div className="row alert-end">
        <p className="sub note">{t('The same alerts also show inside the app.')}</p>
        <button className="button is-primary" disabled={isSaving}>{isSaved ? t('Saved') : t('Save changes')}</button>
      </div>
      <p className="sr-only" role="status">{isSaved && t('Saved')}</p>
    </form>
  )
}
