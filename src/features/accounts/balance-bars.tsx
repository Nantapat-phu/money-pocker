'use client'

import type { CSSProperties } from 'react'
import { dayOfMonth } from '@/domain/dates'
import type { Day, Satang } from '@/domain/types'
import { baht } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'

type Props = { days: { day: Day; balance: Satang }[]; picked: Day; onPick: (index: number) => void }

/** One bar for each day. Orange bars are below zero. Pointing at a bar, or reaching it with the keyboard, picks that day. */
export function BalanceBars({ days, picked, onPick }: Props) {
  const { dates } = useI18n()
  const most = Math.max(...days.map((d) => Math.abs(d.balance)), 1)
  return (
    <div className="balance-bars">
      {days.map(({ day, balance }, i) => (
        <button
          key={day}
          type="button"
          aria-label={`${dates.long(day)}, ${baht(balance)}`}
          aria-pressed={day === picked}
          onPointerEnter={() => onPick(i)}
          onFocus={() => onPick(i)}
          onClick={() => onPick(i)}
        >
          <span><i className={balance < 0 ? 'is-below' : undefined} style={{ '--height': Math.abs(balance) / most } as CSSProperties} /></span>
          <small aria-hidden>{(i === 0 || dayOfMonth(day) % 5 === 0) && dayOfMonth(day)}</small>
        </button>
      ))}
    </div>
  )
}
