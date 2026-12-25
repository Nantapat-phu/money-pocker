'use client'

import { noticesOn, type Notice } from '@/domain/reports/notices'
import type { Day } from '@/domain/types'
import { useI18n } from '@/i18n/provider'
import { NOTICES } from './notices'
import './notice-bar.css'

/** It cannot be closed: a promise to tell people is only kept when they can see it. */
export function NoticeBar({ today, notices = NOTICES }: { today: Day; notices?: readonly Notice[] }) {
  const { t, dates } = useI18n()
  return noticesOn(notices, today).map(({ starts, text }) => (
    <p className="notice-bar" key={starts + text}>
      <strong>{t(starts > today ? 'From {date}' : 'Since {date}', { date: dates.longYear(starts) })}</strong> {t(text)}
    </p>
  ))
}
