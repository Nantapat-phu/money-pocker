'use client'

import { useState } from 'react'
import { addMonths, makeDay, yearOf } from '@/domain/dates'
import type { Day } from '@/domain/types'
import { useI18n } from '@/i18n/provider'
import { Icon } from '../icon'
import { moveInGrid } from './move-in-grid'
import { usePopover } from '../hooks/use-popover'
import './month-picker.css'

const COLUMNS = 3
/** Months are given by their first day. */
type Props = { value: Day; onChange: (month: Day) => void; min: Day; max: Day }

/** One month back or forward, or any month from a small calendar. */
export function MonthPicker({ value, onChange, min, max }: Props) {
  const { t, dates } = useI18n()
  const { isOpen, close, buttonProps, panelProps } = usePopover({ height: 320, onOpen: (panel) => (panel.querySelector<HTMLElement>('[aria-pressed=true]') ?? panel.querySelector<HTMLElement>('.month-grid button:not(:disabled)'))?.focus() })
  const [shown, setShown] = useState<number | null>(null)
  const year = shown ?? yearOf(value)
  const turn = (by: number) => onChange(addMonths(value, by))

  return (
    <div className="month-picker">
      <button type="button" className="round-button is-plain" aria-label={t('Previous month')} disabled={value <= min} onClick={() => turn(-1)}><Icon name="left" /></button>
      <button {...buttonProps} className="month-button" aria-haspopup="dialog" aria-expanded={isOpen} aria-label={`${t('Month')}, ${dates.monthYear(value)}`} onClick={() => setShown(null)}>
        <Icon name="calendar" /><span key={value}>{dates.monthYear(value)}</span>
      </button>
      <button type="button" className="round-button is-plain" aria-label={t('Next month')} disabled={value >= max} onClick={() => turn(1)}><Icon name="right" /></button>
      <div {...panelProps} className="popover month-panel" role="dialog" aria-label={t('Month')}>
        {isOpen && (
          <>
            <div className="row">
              <button type="button" className="round-button is-plain" aria-label={t('Previous year')} disabled={year <= yearOf(min)} onClick={() => setShown(year - 1)}><Icon name="left" /></button>
              <strong aria-live="polite">{dates.year(makeDay(year, 1, 1))}</strong>
              <button type="button" className="round-button is-plain" aria-label={t('Next year')} disabled={year >= yearOf(max)} onClick={() => setShown(year + 1)}><Icon name="right" /></button>
            </div>
            <div className="month-grid" onKeyDown={(e) => moveInGrid(e, COLUMNS)}>
              {Array.from({ length: 12 }, (_, i) => makeDay(year, i + 1, 1)).map((month) => (
                <button
                  key={month}
                  type="button"
                  aria-label={dates.monthYear(month)}
                  aria-pressed={month === value}
                  disabled={month < min || month > max}
                  onClick={() => {
                    close()
                    onChange(month)
                  }}
                >
                  {dates.shortMonth(month)}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
