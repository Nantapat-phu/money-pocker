'use client'

import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { dayOfMonth } from '@/domain/dates'
import type { Day } from '@/domain/types'
import { useI18n } from '@/i18n/provider'
import { cx } from '../cx'
import './heat-grid.css'

const LEVELS = ['#34342d', '#6b3a28', '#994526', '#cb5a35', '#f0a489']
const STEPS: Record<string, number> = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }

export const useEntryCount = () => {
  const { t } = useI18n()
  return (n: number) => (n === 0 ? t('Nothing logged') : n === 1 ? t('1 entry') : t('{n} entries', { n }))
}

type Props = { days: { day: Day; count: number; isNoSpend?: boolean }[]; /** Leaves out the days before it. */ from?: Day }

/** One square a day, one column a week. `days` starts on the first day of a week. */
export function HeatGrid({ days, from = '' }: Props) {
  const { t, dates } = useI18n()
  const countText = useEntryCount()
  const entries = ({ count, isNoSpend }: Props['days'][number]) => (count === 0 && isNoSpend ? t('No spending') : countText(count))
  const [open, setOpen] = useState<number | null>(null)
  const [focused, setFocused] = useState(days.length - 1)
  const scroller = useRef<HTMLDivElement>(null)
  const weeks = Math.ceil(days.length / 7)
  // on a phone the grid is wider than the screen, and the newest days matter most
  useLayoutEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth
  }, [days.length])

  const move = (event: KeyboardEvent, index: number) => {
    if (event.key === 'Escape') setOpen(null)
    const to = index + (STEPS[event.key] ?? 0)
    if (!STEPS[event.key] || !days[to] || days[to].day < from) return
    event.preventDefault()
    setFocused(to)
    scroller.current?.querySelector<HTMLElement>(`[data-index="${to}"]`)?.focus()
  }
  const monthOver = (week: number) => {
    const first = days.slice(week * 7, week * 7 + 7).find(({ day }) => dayOfMonth(day) === 1)
    // the month it starts in, when there is room before the next one
    const isStart = week === 0 && !days.slice(7, 21).some(({ day }) => dayOfMonth(day) === 1)
    return first || isStart ? dates.shortMonth(first?.day ?? days[0]!.day) : ''
  }
  const shown = open === null ? undefined : days[open]
  const week = Math.floor((open ?? 0) / 7)

  return (
    <div className="heat-scroll" ref={scroller}>
      <div className="heat" style={{ '--weeks': weeks }} role="group" aria-label={t('Entries on each day')} onPointerLeave={(e) => e.pointerType === 'mouse' && setOpen(null)}>
        <div className="heat-months" aria-hidden>
          {Array.from({ length: weeks }, (_, i) => <span key={i}>{monthOver(i)}</span>)}
        </div>
        {days.slice(0, 7).map(({ day }, row) => (
          <div key={row} className="heat-row">
            <span className="heat-weekday note">{dates.shortWeekday(new Date(day).getUTCDay())}</span>
            {days.map((d, i) =>
              i % 7 !== row ? null : d.day < from ? <span key={d.day} /> : (
                <button
                  key={d.day}
                  type="button"
                  data-index={i}
                  tabIndex={i === focused ? 0 : -1}
                  className={cx('heat-day', d.isNoSpend && !d.count && 'is-no-spend')}
                  style={{ background: LEVELS[Math.min(4, d.count)], '--delay': `${Math.floor(i / 7) * 14 + row * 8}ms` }}
                  aria-label={`${dates.short(d.day)}, ${entries(d)}`}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(i)}
                  onFocus={() => setOpen(i)}
                  onBlur={() => setOpen(null)}
                  onClick={() => setOpen(i)}
                  onKeyDown={(e) => move(e, i)}
                />
              ),
            )}
          </div>
        ))}
        {shown && (
          <div role="tooltip" className="heat-tip" style={{ '--week': week, '--row': open! % 7, '--shift': week > weeks - 5 ? '-88%' : week < 3 ? '-20%' : '-50%' }}>
            <strong>{entries(shown)}</strong>
            <span className="note">{dates.short(shown.day)}</span>
          </div>
        )}
      </div>
    </div>
  )
}

export function HeatScale() {
  const { t } = useI18n()
  return (
    <span className="heat-scale note">
      {t('Fewer')}
      <span aria-hidden>{LEVELS.map((colour) => <i key={colour} style={{ background: colour }} />)}</span>
      {t('More')}
    </span>
  )
}
