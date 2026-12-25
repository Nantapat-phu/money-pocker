'use client'

import { useState } from 'react'
import { addDays, addMonths, dayOfMonth, daysInMonth, eachDay, firstOfMonth, monthOf, weekdayOf, yearOf } from '@/domain/dates'
import type { Day } from '@/domain/types'
import { useI18n } from '@/i18n/provider'
import { cx } from '../cx'
import { Icon } from '../icon'
import { moveInGrid } from './move-in-grid'
import { usePopover } from '../hooks/use-popover'
import './date-picker.css'

const WEEK = 7
type Props = {
  label: string
  value: Day | null
  onChange: (day: Day) => void
  today: Day
  weekStart: 0 | 1
  min?: Day
  max?: Day
  /** Days that are one press away. */
  quick?: { label: string; day: Day }[]
  /** The date can be left empty. */
  onClear?: () => void
  errorId?: string
}

/** A day from a calendar, in the site's own look. Arrows move by day and week. */
export function DatePicker({ label, value, onChange, today, weekStart, min = '1900-01-01', max = '2199-12-31', quick = [], onClear, errorId }: Props) {
  const { t, dates } = useI18n()
  const { isOpen, close, buttonProps, panelProps } = usePopover({
    height: 430,
    onOpen: (panel) => (panel.querySelector<HTMLElement>('[data-days] [aria-pressed=true]') ?? panel.querySelector<HTMLElement>('[data-days] button:not(:disabled)'))?.focus(),
  })
  const [shown, setShown] = useState<Day | null>(null)
  const month = firstOfMonth(shown ?? value ?? (today > max ? max : today < min ? min : today))
  const last = addDays(month, daysInMonth(yearOf(month), monthOf(month)) - 1)
  const text = value ? `${dates.shortWeekday(weekdayOf(value))} ${dates.shortYear(value)}` : onClear ? t('No date') : t('Choose a date')
  const pick = (day: Day) => {
    close()
    onChange(day)
  }
  return (
    <div className="picker">
      <button {...buttonProps} className="field-box picker-button" aria-haspopup="dialog" aria-expanded={isOpen} aria-label={`${label}, ${value ? `${dates.full(value)} ${dates.year(value)}` : text}`} aria-describedby={errorId} onClick={() => setShown(null)}>
        <span className={cx(!value && 'sub')}>{text}</span>
        <Icon name="calendar" />
      </button>
      <div {...panelProps} className="popover date-picker" role="dialog" aria-label={label}>
        {isOpen && (
          <>
            <div className="row">
              <button type="button" className="round-button is-plain" aria-label={t('Previous month')} disabled={month <= min} onClick={() => setShown(addMonths(month, -1))}><Icon name="left" /></button>
              <strong aria-live="polite">{dates.monthYear(month)}</strong>
              <button type="button" className="round-button is-plain" aria-label={t('Next month')} disabled={last >= max} onClick={() => setShown(addMonths(month, 1))}><Icon name="right" /></button>
            </div>
            <div className="date-grid sub note" aria-hidden>{Array.from({ length: WEEK }, (_, i) => <span key={i}>{dates.shortWeekday((i + weekStart) % WEEK)}</span>)}</div>
            <div key={month} className="date-grid" data-days onKeyDown={(e) => moveInGrid(e, WEEK)}>
              {eachDay(month, last).map((day, i) => (
                <button
                  key={day}
                  type="button"
                  style={i ? undefined : { gridColumnStart: ((weekdayOf(day) - weekStart + WEEK) % WEEK) + 1 }}
                  className={cx(day === today && 'is-today')}
                  aria-label={`${dates.full(day)}${day === today ? `, ${t('today')}` : ''}`}
                  aria-pressed={day === value}
                  disabled={day < min || day > max}
                  onClick={() => pick(day)}
                >
                  {dayOfMonth(day)}
                </button>
              ))}
            </div>
            {(quick.length > 0 || onClear) && (
              <div className="date-quick">
                {quick.map(({ label, day }) => <button key={day} type="button" className="button" aria-pressed={day === value} onClick={() => pick(day)}>{label}</button>)}
                {onClear && (
                  <button type="button" className="button" aria-pressed={!value} onClick={() => {
                    close()
                    onClear()
                  }}>{t('No date')}</button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
