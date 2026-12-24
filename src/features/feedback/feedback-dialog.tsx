'use client'

import { useId, useRef, useState, type FormEvent } from 'react'
import { msg, RuleError } from '@/domain/errors'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { Dialog } from '@/ui/dialog'
import { FormError } from '@/ui/field'
import { Segmented } from '@/ui/segmented'
import type { Section } from '../site/sections'
import { useSite } from '../site/site-provider'
import { sendFeedback } from './actions'
import { feedbackRow, KINDS, MESSAGE_LENGTH, type Kind } from './feedback'
import './feedback-dialog.css'

export type Draft = { kind: Kind; message: string }
export const NO_DRAFT: Draft = { kind: 'problem', message: '' }

type Props = { section: Section; draft: Draft; onDraft: (draft: Draft) => void; onClose: () => void }

/** A message to the person who runs the site. What is typed belongs to the page around it, so closing the window keeps it. */
export function FeedbackDialog({ section, draft, onDraft, onClose }: Props) {
  const { t } = useI18n()
  const { mode } = useSite()
  const [isSending, setSending] = useState(false)
  const [isDone, setDone] = useState(false)
  const [refusal, setRefusal] = useState<Pick<RuleError, 'message' | 'params' | 'field'> | null>(null)
  const box = useRef<HTMLTextAreaElement>(null)
  const id = useId()
  const { question } = KINDS.find((k) => k.value === draft.kind)!
  // a face is one character, as it is in the database
  const length = [...draft.message.trim()].length
  const problem = refusal ? t(refusal.message, refusal.params) : undefined
  const isAboutText = refusal?.field === 'message'

  const change = (changed: Partial<Draft>) => {
    if (isSending) return
    setRefusal(null)
    onDraft({ ...draft, ...changed })
  }
  const send = async (event: FormEvent) => {
    event.preventDefault()
    if (isSending) return
    const input = { ...draft, section, screen: `${window.innerWidth}x${window.innerHeight}` }
    setRefusal(null)
    setSending(true)
    try {
      feedbackRow(input, '')
      const refused = mode === 'demo' ? null : await sendFeedback(input)
      if (refused) return setRefusal(refused)
      if (mode === 'live') onDraft(NO_DRAFT)
      setDone(true)
    } catch (error) {
      const refused = error instanceof RuleError ? error : new RuleError(msg('Not sent. Check your connection and try again.'))
      setRefusal(refused)
      if (refused.field === 'message') box.current?.focus()
    } finally {
      setSending(false)
    }
  }

  return (
    <Dialog title={isDone ? t('Thank you') : t('Send feedback')} isHeld={isSending} onClose={onClose}>
      {(close) => isDone ? (
        <>
          <p role="status">{mode === 'demo' ? t('This is the demo, so nothing was sent. Sign in to send real feedback.') : t('Your feedback was sent.')}</p>
          <div className="form-end"><button type="button" className="button is-primary" onClick={close} autoFocus>{t('Close')}</button></div>
        </>
      ) : (
        <form className="feedback-form" onSubmit={send} noValidate>
          <p className="sub">{t('Tell us what went wrong, or what would make this easier.')}</p>
          <Segmented label={t('What it is about')} value={draft.kind} onChange={(kind) => change({ kind })} options={KINDS.map(({ value, label }) => ({ value, label: t(label) }))} />
          <div className="field">
            <label htmlFor={id}>{t(question)}</label>
            <textarea ref={box} id={id} className="field-box" rows={5} readOnly={isSending} value={draft.message} aria-invalid={isAboutText} aria-describedby={`${id}-note`} onChange={(e) => change({ message: e.target.value })} />
            <small id={`${id}-note`}>
              <span className={cx(isAboutText && 'is-wrong')}>{isAboutText && problem}</span>
              <span className={cx(length > MESSAGE_LENGTH && 'is-wrong')}>{length.toLocaleString('en-US')} / {MESSAGE_LENGTH.toLocaleString('en-US')}</span>
            </small>
          </div>
          <p className="dialog-note note">{t('Sent with it: the page name, your screen size and your browser. Your money data is never included.')}</p>
          <FormError>{isAboutText ? undefined : problem}</FormError>
          <div className="form-end">
            <button type="button" className="button" onClick={close} disabled={isSending}>{t('Close')}</button>
            <button className="button is-primary" disabled={isSending}>{t('Send')}</button>
          </div>
        </form>
      )}
    </Dialog>
  )
}
