'use client'

import Link from 'next/link'
import { useMemo, useState, useSyncExternalStore } from 'react'
import { activeAccounts, holdsMoney } from '@/domain/accounts'
import { hourInThailand } from '@/domain/dates'
import type { Outlook } from '@/domain/forecast'
import { entriesIn, totalBalance } from '@/domain/ledger'
import { pockerMood, type Mood } from '@/domain/mood'
import { useI18n } from '@/i18n/provider'
import { Icon } from '@/ui/icon'
import { coinsFrom, hop, stamp } from '@/ui/motion'
import { isReady } from '../site/pages'
import type { Section } from '../site/sections'
import { useSite } from '../site/site-provider'
import { usePockerLines } from './use-pocker-lines'

/** The size of each picture, so that nothing moves when it arrives. */
const PICTURES: Record<Mood, { width: number; height: number }> = { angry: { width: 305, height: 360 }, normal: { width: 290, height: 339 }, rich: { width: 307, height: 339 } }
/** What falls out of Pocker when it is pressed. */
const COINS: Record<Mood, number> = { angry: 3, normal: 7, rich: 14 }
const never = () => () => {}

/** Says hello, and Pocker says how the month is going. */
export function Greeting({ now }: { now: Outlook }) {
  const { t, dates } = useI18n()
  const { base, ledger, today } = useSite()
  const [line, setLine] = useState(0)
  // the server draws the page too, and it can be another hour by the time it is here
  const hour = useSyncExternalStore(never, () => hourInThailand(), () => null)
  const logged = ledger.transactions.filter((entry) => entry.happened_on === today).length
  const isNoSpend = ledger.no_spend_days.some((d) => d.day === today)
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
  const hasCard = activeAccounts(ledger.accounts).some((a) => !holdsMoney(a))
  const links: { to: Section; text: string }[] = [
    { to: 'goals', text: t('See my limits') },
    { to: 'upcoming', text: t('What is due') },
    { to: 'loans', text: t('Who owes who') },
    { to: 'accounts', text: hasCard ? t('Pay the card bill') : t('See my accounts') },
  ]

  return (
    <section className="card greeting" style={{ '--span': 8 }}>
      <div>
        <h2>{hour === null ? t('Hello, {name}', name) : hour < 5 || hour >= 17 ? t('Good evening, {name}', name) : hour < 12 ? t('Good morning, {name}', name) : t('Good afternoon, {name}', name)}</h2>
        <p className="sub">
          {t('{date}. {news}', { date: dates.full(today), news: logged > 1 ? t('{n} things logged today.', { n: logged }) : logged ? t('1 thing logged today.') : isNoSpend ? t('No spending today.') : t('Nothing logged today yet.') })}
        </p>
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
