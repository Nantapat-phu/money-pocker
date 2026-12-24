'use client'

import { useState } from 'react'
import { msg } from '@/domain/errors'
import { useI18n } from '@/i18n/provider'
import { Avatar } from '../site/avatar'
import { useSite } from '../site/site-provider'
import { photoProblem, smallPhoto } from './photo'

export function PhotoCard() {
  const { t, dates } = useI18n()
  const { mode, user, ledger, setPhoto } = useSite()
  const { display_name, photo_path } = ledger.profile
  const [message, setMessage] = useState<string>(msg('JPG, PNG or WebP, up to 5 MB.'))
  const [isSaving, setSaving] = useState(false)
  const first = ledger.transactions.reduce<string | null>((min, { happened_on: day }) => (min && min < day ? min : day), null)

  const change = async (photo: string | null, done: string) => {
    setSaving(true)
    await setPhoto(photo).then(
      () => setMessage(done),
      () => setMessage(msg('Not saved. Check your connection and try again.')),
    )
    setSaving(false)
  }
  const choose = async (file: File) => {
    const problem = await photoProblem(file)
    if (problem) return setMessage(problem)
    const photo = await smallPhoto(file).catch(() => null)
    if (!photo) return setMessage(msg('That file could not be opened. Choose another picture.'))
    await change(photo, msg('Photo updated.'))
  }
  return (
    <section className="card is-orange on-dark photo-card" style={{ '--span': 5 }}>
      <Avatar className="is-large" />
      <div className="photo-tools">
        <label className="button">
          {photo_path ? t('Change photo') : t('Add photo')}
          <input
            className="sr-only"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={isSaving}
            onChange={(e) => {
              const file = e.target.files?.[0]
              // the same file can be chosen again
              e.target.value = ''
              if (file) void choose(file)
            }}
          />
        </label>
        {photo_path && <button type="button" className="button" disabled={isSaving} onClick={() => change(null, msg('Photo removed.'))}>{t('Remove photo')}</button>}
      </div>
      <p className="note photo-message" role="status">{t(message)}</p>
      <div className="photo-name">
        <p className="big">{display_name}</p>
        <p>{user.email}</p>
        <p>
          {first && t('Logging since {month}.', { month: dates.monthYear(first) })} {mode === 'demo' && t('This is a sample account.')}
        </p>
      </div>
    </section>
  )
}
