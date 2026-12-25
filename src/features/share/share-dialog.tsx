'use client'

import { useEffect, useMemo, useState } from 'react'
import type { Period } from '@/domain/periods'
import { wrapOf } from '@/domain/reports/wrap'
import { useI18n } from '@/i18n/provider'
import { saveFiles } from '@/lib/save-file'
import { cx } from '@/ui/cx'
import { Dialog } from '@/ui/controls/dialog'
import { FormError } from '@/ui/controls/field'
import { Segmented } from '@/ui/controls/segmented'
import { photoAddress } from '../site/avatar'
import { useSite } from '../site/site-provider'
import { drawPictures, type Drawn } from './draw'
import type { Style } from './pictures'
import { wordsOf, type Words } from './words'
import './share-dialog.css'

/** The month as pictures for friends. They are made on this device and go only where the user sends them. */
export function ShareDialog({ period, onClose }: { period: Period; onClose: () => void }) {
  const { t, tName, dates, language } = useI18n()
  const { ledger, today } = useSite()
  const { display_name: name, photo_path } = ledger.profile
  const [style, setStyle] = useState<Style>('five')
  const [showsAmounts, setShowsAmounts] = useState(false)
  const [drawn, setDrawn] = useState<{ of: object; pictures: Drawn[] } | null>(null)
  const [failed, setFailed] = useState<{ of: object; at: 'making' | 'sending' } | null>(null)
  const [leftOut, setLeftOut] = useState<string[]>([])
  const [tries, setTries] = useState(0)
  const [isBusy, setBusy] = useState(false)

  const wrap = useMemo(() => wrapOf(ledger, period, today), [ledger, period, today])
  const wanted = useMemo(() => wrap && { style, wrap, words: wordsOf(wrap, { t, tName, dates }, showsAmounts) }, [wrap, style, showsAmounts, t, tName, dates])
  // pictures with amounts stay on the screen until the ones without are ready, but they cannot be sent any more
  const pictures = wanted && drawn?.of === wanted ? drawn.pictures : null
  const problem = failed && failed.of === wanted ? failed.at : null
  const all = pictures?.map(({ file }) => file) ?? []
  const files = pictures?.filter(({ name }) => !leftOut.includes(name)).map(({ file }) => file) ?? []
  const [total, chosen] = [drawn?.pictures.length ?? 0, drawn?.pictures.filter(({ name }) => !leftOut.includes(name)).length ?? 0]
  const choose = (name: string, isOn: boolean) => setLeftOut(isOn ? leftOut.filter((n) => n !== name) : [...leftOut, name])

  useEffect(() => {
    if (!wanted) return
    let isOld = false
    const { style, ...things } = wanted
    drawPictures(style, { ...things, mood: things.wrap.mood, language, name, photo: photo_path && photoAddress(photo_path) })
      .then((pictures) => (isOld ? letGo(pictures) : setDrawn({ of: wanted, pictures })))
      .catch((error) => {
        console.error(error)
        if (!isOld) setFailed({ of: wanted, at: 'making' })
      })
    return () => void (isOld = true)
  }, [wanted, language, name, photo_path, tries])
  useEffect(() => () => letGo(drawn?.pictures ?? []), [drawn])

  const send = async (how: () => Promise<void>) => {
    setFailed(null)
    setBusy(true)
    try {
      await how()
    } catch (error) {
      // closing the list of apps is not a problem
      if ((error as Error).name === 'AbortError') return
      console.error(error)
      setFailed({ of: wanted!, at: 'sending' })
    } finally {
      setBusy(false)
    }
  }
  const tryAgain = () => {
    setFailed(null)
    setTries(tries + 1)
  }
  return (
    <Dialog title={t('Share {month}', { month: dates.monthYear(period.month) })} isWide={Boolean(wrap)} onClose={onClose}>
      {(close) => !wanted ? (
        <>
          <p>{t('Nothing was spent in this month, so there is no picture to make yet.')}</p>
          <div className="form-end"><button type="button" className="button" onClick={close}>{t('Close')}</button></div>
        </>
      ) : (
        <>
          <div className="share-choices">
            <Segmented label={t('Pictures')} value={style} onChange={setStyle} options={[{ value: 'five', label: t('Five pictures') }, { value: 'one', label: t('One picture') }]} />
            <label className="share-amounts"><input className="check" type="checkbox" checked={showsAmounts} onChange={(e) => setShowsAmounts(e.target.checked)} />{t('Show amounts in baht')}</label>
          </div>
          <div className={cx('share-pictures', drawn?.of && `is-${(drawn.of as typeof wanted).style}`)} aria-busy={!pictures && !problem} tabIndex={0} role="group" aria-label={t('How it looks')}>
            {drawn?.pictures.map(({ name, url }, i) => {
              // eslint-disable-next-line @next/next/no-img-element -- made on this device
              const image = <img src={url} alt={aboutPicture(name, (drawn.of as typeof wanted).words)} />
              return total === 1 ? <div key={name}>{image}</div> : (
                <label key={name}>{image}<input className="check" type="checkbox" checked={!leftOut.includes(name)} onChange={(e) => choose(name, e.target.checked)} aria-label={t('Picture {number} of {total}', { number: i + 1, total })} /></label>
              )
            })}
            {!drawn && !problem && <p className="hint">{t('Making the pictures…')}</p>}
          </div>
          {total > 1 && (
            <div className="row">
              <p><strong aria-live="polite">{t('{count} of {total} pictures chosen', { count: chosen, total })}</strong> <span className="sub">{t('Tap a picture to leave it out or put it back.')}</span></p>
              <button type="button" className="button" onClick={() => setLeftOut(chosen ? drawn!.pictures.map(({ name }) => name) : [])}>{chosen ? t('Choose none') : t('Choose all')}</button>
            </div>
          )}
          <p className="hint">{t('Your name and photo are on every picture. Names and notes of entries never are. The pictures are made on this device, so nobody sees them until you send them.')}</p>
          <FormError>{problem === 'making' ? t('The pictures could not be made. Check your connection.') : problem ? t('The pictures could not be sent. Try again, or save them first.') : undefined}</FormError>
          <div className="form-end">
            <button type="button" className="button" onClick={close}>{t('Cancel')}</button>
            {problem === 'making' ? <button type="button" className="button is-primary" onClick={tryAgain}>{t('Try again')}</button>
              : <button type="button" className="button" disabled={!files.length || isBusy} onClick={() => send(() => saveFiles(files))}>{files.length > 1 ? t('Save {count} pictures', { count: files.length }) : t('Save picture')}</button>}
            {pictures && navigator.canShare?.({ files: all }) && <button type="button" className="button is-primary" disabled={!files.length || isBusy} onClick={() => send(() => navigator.share({ files }))}>{t('Share')}</button>}
          </div>
        </>
      )}
    </Dialog>
  )
}

const letGo = (pictures: Drawn[]) => pictures.forEach(({ url }) => URL.revokeObjectURL(url))

/** What a picture says, for somebody who does not see it. */
function aboutPicture(name: string, { when, cover, most, days, often, kept, compared }: Words): string {
  const parts: Record<string, (string | null)[]> = {
    start: [cover.title, when, cover.text],
    most: [most.label, most.name, most.share, most.text],
    days: [days.title, days.text],
    often: [often.title, ...often.rows.map(({ count, text }) => `${count} ${text}`)],
    kept: [kept.title, kept.share, kept.text, compared, kept.pill],
    month: [cover.title, when, most.heading, most.share, kept.title, kept.share, days.title, compared],
  }
  return parts[name]!.filter(Boolean).join('. ').replace(/\.\. /g, '. ')
}
