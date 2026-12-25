'use client'

import Link from 'next/link'
import { useMemo, useState, useSyncExternalStore } from 'react'
import { activeAccounts, haveAndOwe, holdsMoney } from '@/domain/ledger/accounts'
import { hourInThailand } from '@/domain/dates'
import type { Outlook } from '@/domain/insights/forecast'
import { roomADay } from '@/domain/insights/insights'
import { entriesIn, totalBalance } from '@/domain/ledger/ledger'
import { BAHT } from '@/domain/money'
import { pockerMood, type Mood } from '@/domain/insights/mood'
import { baht } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { Icon } from '@/ui/icon'
import { coinsFrom, hop, stamp } from '@/ui/motion'
import { RollingNumber } from '@/ui/charts/rolling-number'
import { isReady } from '../site/pages'
import type { Section } from '../site/sections'
import { useSite } from '../site/site-provider'
import { usePockerLines } from './use-pocker-lines'

/** The size of each picture, so that nothing moves when it arrives. */
const PICTURES: Record<Mood, { width: number; height: number }> = { angry: { width: 305, height: 360 }, normal: { width: 290, height: 339 }, rich: { width: 307, height: 339 } }
/** What falls out of Pocker when it is pressed. */
const COINS: Record<Mood, number> = { angry: 3, normal: 7, rich: 14 }
/** From here on the balance has too many digits for the big size. */
const LONG = 100_000 * BAHT
const never = () => () => {}

/** What there is, what can be spent of it a day, and Pocker says how the month is going. */
export function Greeting({ now }: { now: Outlook }) {
  const { t, dates } = useI18n()
  const { base, ledger, today } = useSite()
  const [line, setLine] = useState(0)
  // the server draws the page too, and it can be another hour by the time it is here
  const hour = useSyncExternalStore(never, () => hourInThailand(), () => null)
  const logged = ledger.transactions.filter((entry) => entry.happened_on === today).length
  const total = useMemo(() => totalBalance(ledger), [ledger])
  const mood = pockerMood({ total, saving: now.saving, goal: ledger.profile.saving_goal, hasEntries: entriesIn(ledger.transactions, now.period).length > 0 })
  const lines = usePockerLines({ mood, total, now, logged })
  const cheer = (picture: HTMLElement) => {
    if (mood === 'angry') stamp(picture)
    else hop(picture, mood === 'rich' ? 64 : 46)
    // at the top of the jump
    setTimeout(coinsFrom(picture), 200, COINS[mood])
  }
  const name = { name: ledger.profile.display_name }
  const accounts = activeAccounts(ledger.accounts)
  const hasCard = accounts.some((a) => !holdsMoney(a))
  const count = accounts.filter(holdsMoney).length
  const owes = useMemo(() => haveAndOwe(ledger).owe > 0, [ledger])
  const room = useMemo(() => roomADay(ledger, now, today), [ledger, now, today])
  const links: { to: Section; text: string }[] = [
    { to: 'goals', text: t('See my limits') },
    { to: 'upcoming', text: t('What is due') },
    { to: 'loans', text: t('Who owes who') },
    { to: 'accounts', text: hasCard ? t('Pay the card bill') : t('See my accounts') },
  ]

  const say = { amount: baht(room.aDay), day: dates.long(now.period.end), goal: baht(ledger.profile.saving_goal), due: baht(room.due), n: count }
  const keeps = () => {
    if (room.keeps === 'unknown') return t('Add your income to see what you can spend a day.')
    if (room.keeps === 'nothing') return t('This month already costs more than it brings in, with what is still due.')
    if (room.keeps === 'goal') return room.due ? t('and you still save your {goal} goal, with {due} set aside for what is due.', say) : t('and you still save your {goal} goal.', say)
    return room.due ? t('and the month costs no more than it brings in, with {due} set aside for what is due.', say) : t('and the month costs no more than it brings in.')
  }

  return (
    <section className="card greeting" style={{ '--span': 7 }}>
      <div>
        <h2>{hour === null ? t('Hello, {name}', name) : hour < 5 || hour >= 17 ? t('Good evening, {name}', name) : hour < 12 ? t('Good morning, {name}', name) : t('Good afternoon, {name}', name)}</h2>
        <p className="sub">{t('Balance')}</p>
        <p className={cx('greeting-balance', Math.abs(total) >= LONG && 'is-long')}><RollingNumber value={total} format={baht} /></p>
        <p className="sub">{count === 1 ? (owes ? t('In 1 account, after the card bill') : t('In 1 account')) : owes ? t('In {n} accounts, after the card bill', say) : t('In {n} accounts', say)}</p>
        <div className="greeting-room">
          {room.keeps === 'nothing' ? <p className="lead">{t('Nothing is left to spend')}</p> : room.keeps !== 'unknown' && <p className="lead">{now.daysLeft ? t('{amount} a day until {day}', say) : t('{amount} more today', say)}</p>}
          <p className="sub">{keeps()}</p>
        </div>
        <ul>
          {links.filter(({ to }) => isReady(to)).map(({ to, text }) => <li key={to}><Link href={`${base}/${to}`}><i><Icon name="right" /></i>{text}</Link></li>)}
        </ul>
      </div>
      <div className="greeting-picture">
        <button
          type="button"
          className="pocker"
          aria-label={t('Hear something else')}
          onClick={(e) => {
            cheer(e.currentTarget.querySelector('img')!)
            setLine(line + 1)
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- an svg needs no other sizes */}
          <img src={`/pocker/${mood}.svg`} alt="" {...PICTURES[mood]} />
        </button>
        <div className="pocker-cloud">
          <svg aria-hidden viewBox="0 0 320 180" preserveAspectRatio="none">
            <path d="M70 150C28 154 6 124 22 96C2 66 26 34 60 40C78 8 126 2 150 24C176 0 226 4 242 34C284 26 314 58 298 92C318 124 290 156 250 148C230 176 178 180 158 160C134 180 88 176 70 150Z" />
          </svg>
          <p className="pocker-says" aria-live="polite"><span key={line}>{lines[line % lines.length]}</span></p>
        </div>
      </div>
    </section>
  )
}
