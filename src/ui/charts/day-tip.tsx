import type { ReactNode } from 'react'
import { cx } from '../cx'
import './day-tip.css'

type Props = { /** Which square of the calendar it is about, the first is 0. */ place: number; /** Weeks in the calendar. */ rows: number; title: string; aside: string; isDark?: boolean; children: ReactNode }

/** What happened on a day, beside its square in a calendar. The calendar gives the space between its squares as --space. */
export function DayTip({ place, rows, title, aside, isDark, children }: Props) {
  const [column, row] = [place % 7, Math.floor(place / 7)]
  return (
    <div role="tooltip" className={cx('day-tip', isDark && 'is-dark', row >= rows / 2 && 'is-above', column > 3 && 'is-before')} style={{ '--column': column, '--row': row, '--rows': rows }}>
      <p className="row"><strong>{title}</strong><span className="sub">{aside}</span></p>
      {children}
    </div>
  )
}
