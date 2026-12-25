'use client'

import type { KeyboardEvent } from 'react'
import { useT } from '@/i18n/provider'
import { cx } from '../cx'
import { Icon } from '../icon'
import { moveInGrid } from './move-in-grid'
import { usePopover } from '../hooks/use-popover'
import './time-field.css'

const two = (n: number) => String(n).padStart(2, '0')
const HOURS = Array.from({ length: 24 }, (_, i) => two(i))
const MINUTES = Array.from({ length: 12 }, (_, i) => two(i * 5))
const COLUMNS = 6
/** The hour, then the minute after a colon or, as the keypad of a phone has none, right behind it. */
const PARTS = /^(\d{1,2}?)(?:[:.](\d{0,2})|(\d{2}))?$/

type Props = { label: string; /** 'HH:MM', or whatever has been typed so far. */ value: string; onChange: (value: string) => void; disabled?: boolean; error?: string; errorId?: string }

/** A time that can be typed, or picked from the hours and minutes behind the clock. */
export function TimeField({ label, value, onChange, disabled, error, errorId }: Props) {
  const t = useT()
  const { isOpen, close, buttonProps, panelProps } = usePopover({
    height: 420,
    onOpen: (panel) => (panel.querySelector<HTMLElement>('[aria-pressed=true]') ?? panel.querySelector('button'))?.focus(),
  })
  const [, hour = '', typed, minute = typed ?? ''] = PARTS.exec(value.trim()) ?? []
  const grid = (name: string, of: string[], chosen: string, choose: (part: string) => string) => (
    <>
      <p>{name}</p>
      <div className="time-grid" onKeyDown={(e: KeyboardEvent<HTMLElement>) => moveInGrid(e, COLUMNS)}>
        {of.map((part) => (
          <button key={part} type="button" aria-label={`${name} ${part}`} aria-pressed={part === two(Number(chosen))} onClick={() => onChange(choose(part))}>{part}</button>
        ))}
      </div>
    </>
  )
  return (
    <div className={cx('field-box time-field', disabled && 'is-off')} aria-invalid={Boolean(error)}>
      <input value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} inputMode="numeric" maxLength={5} autoComplete="off" aria-label={label} aria-invalid={Boolean(error)} aria-describedby={errorId} />
      <button {...buttonProps} disabled={disabled} aria-label={t('{label}, choose from a clock', { label })}><Icon name="clock" /></button>
      <div {...panelProps} className="popover time-panel" role="dialog" aria-label={label}>
        {isOpen && (
          <>
            {grid(t('Hour'), HOURS, hour, (h) => `${h}:${/^\d{1,2}$/.test(minute) ? two(Number(minute)) : '00'}`)}
            {grid(t('Minute'), MINUTES, minute, (m) => `${/^\d{1,2}$/.test(hour) ? two(Number(hour)) : '00'}:${m}`)}
            <div className="row">
              <span className="sub note">{t('Or type any time, like 20:45')}</span>
              <button type="button" className="button is-primary" onClick={close}>{t('Done')}</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
