'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { isDay } from '@/domain/dates'
import { ALL_ENTRIES, listEntries, type EntryFilter } from '@/domain/ledger/entry-list'
import { isWithin, periodNamed, periodOf, weeksOf } from '@/domain/periods'
import type { Day } from '@/domain/types'
import { countOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { Cards } from '@/ui/page/cards'
import { Icon } from '@/ui/icon'
import { MonthPicker } from '@/ui/controls/month-picker'
import { Segmented } from '@/ui/controls/segmented'
import { useMedia } from '@/ui/hooks/use-media'
import { useEntryName } from '../entries/use-entry-name'
import { ExportButton } from '../reports/export-button'
import { useSite } from '../site/site-provider'
import { EntryDays } from './entry-days'
import { readAddress, writeAddress } from './list-address'
import { Pager } from './pager'
import { CategoryTotals, ListTotal, WeekTotals } from './totals'
import { countText } from './words'
import './transactions-page.css'

type View = { month: Day; filter: EntryFilter; /** Where the page starts in the list. */ at: number; hasPages: boolean; openId: number | null; /** Which way the list came from. */ from: 1 | -1; /** Goes up with every page turned, so that only the user makes the list move. */ turn: number; deleted: string | null; /** The entry that was asked for, to bring into sight. */ firstId?: number }

export function TransactionsPage() {
  const { t, tName, dates } = useI18n()
  const { base, ledger, today } = useSite()
  const entryName = useEntryName()
  const params = useSearchParams()
  const startDay = ledger.profile.month_start_day
  const thisMonth = periodOf(today, startDay).month
  // Overview asks for one entry, or for a day, which is shown in its week. Without those it is the list as it was left
  const open = () => {
    const entry = ledger.transactions.find((e) => e.id === Number(params.get('entry')))
    const day = params.get('day')
    const left = readAddress(params, ledger, today)
    const shownDay = entry?.happened_on ?? (isDay(day) ? (day <= today ? day : today) : null)
    const period = shownDay ? periodOf(shownDay, startDay) : periodNamed(left.month, startDay)
    const week = isDay(day) ? (weeksOf(period, ledger.profile.week_start_day).find((w) => isWithin(day, w))?.start ?? null) : null
    const filter: EntryFilter = shownDay ? { ...left.filter, week } : left.filter
    const { entries } = listEntries(ledger, period, filter, today)
    const at = Math.max(0, entries.findIndex((e) => (entry ? e.id === entry.id : e.happened_on === day)))
    return { month: period.month, filter, at, hasPages: true, openId: entry?.id ?? null, from: 1, turn: 0, deleted: null, firstId: entry || week ? entries[at]?.id : undefined } as const
  }
  const [view, setView] = useState<View>(open)
  useEffect(() => {
    if (view.firstId) document.getElementById(`edit-${view.firstId}`)?.scrollIntoView({ block: 'center' })
  }, [view.firstId])
  // the menu and Back can change the address while the page stays, and then it opens again
  const address = useRef<string>(null)
  const openAgain = useEffectEvent(() => {
    const isOwn = address.current === null || address.current === window.location.search
    address.current = window.location.search
    if (!isOwn) setView(open())
  })
  useEffect(() => openAgain(), [params])
  const top = useRef<HTMLDivElement>(null)

  const { filter, month } = view
  const period = periodNamed(month, startDay)
  const list = useMemo(() => listEntries(ledger, periodNamed(month, startDay), filter, today, { name: tName, entry: entryName }), [ledger, month, startDay, filter, today, tName, entryName])
  const firstMonth = useMemo(() => ledger.transactions.reduce((first, { happened_on }) => (happened_on < first ? happened_on : first), today), [ledger.transactions, today])

  const imported = ledger.transactions.filter((entry) => entry.to_check && entry.import_batch_id !== null).length

  const isWide = useMedia('(min-width: 901px)')
  const perPage = isWide ? 15 : 10
  const pages = view.hasPages ? Math.max(1, Math.ceil(list.entries.length / perPage)) : 1
  // the entry that is being changed stays on the screen, also when a tablet is turned
  const opened = list.entries.findIndex((entry) => entry.id === view.openId)
  const page = view.hasPages ? Math.min(Math.floor((opened >= 0 ? opened : view.at) / perPage), pages - 1) : 0
  const shown = view.hasPages ? list.entries.slice(page * perPage, (page + 1) * perPage) : list.entries

  const show = (changed: Partial<View>) => {
    const next = { ...view, openId: null, deleted: null, at: 0, ...changed }
    setView(next)
    // so that a reload, Back and a copied link show the same list. Typing a search changes nothing here, and browsers allow only so many changes
    address.current = writeAddress(next, thisMonth)
    if (window.location.search !== address.current) window.history.replaceState(null, '', window.location.pathname + address.current)
    // the buttons of the list are below it
    if (changed.at !== undefined && top.current!.getBoundingClientRect().top < 0) top.current!.scrollIntoView({ block: 'start' })
  }
  const change = (changed: Partial<EntryFilter>) => show({ filter: { ...filter, ...changed } })
  /** Saving takes a moment, and another entry can be open by then. */
  const closeLine = (id: number) => setView((now) => (now.openId === id ? { ...now, openId: null, at: Math.max(opened, 0) } : now))
  const clear = () => show({ filter: ALL_ENTRIES, hasPages: true })
  const account = ledger.accounts.find((a) => a.id === filter.accountId)
  const monthName = dates.month(month)

  return (
    <>
      <header className="page-head">
        <div><h1>{t('Transactions')}</h1><p>{t('{month}, newest first', { month: dates.monthYear(month) })}</p></div>
        <div className="page-tools">
          <MonthPicker value={month} min={periodOf(firstMonth, startDay).month} max={thisMonth} onChange={(next) => show({ month: next, filter: { ...filter, week: null, categoryId: null }, from: next < month ? -1 : 1 })} />
          <Link className="button" href={`${base}/import`}>{t('Import')}</Link>
          <ExportButton key={month} range={{ start: period.start, end: period.end < today ? period.end : today }} />
        </div>
      </header>
      <Cards className="transactions-page">
        <div className="stack" style={{ '--span': 8 }}>
          <div ref={top} className="list-filters">
            <Segmented
              label={t('Type')}
              value={filter.type}
              onChange={(type) => change({ type, categoryId: null, week: null })}
              options={[{ value: 'all', label: t('All') }, { value: 'want', label: t('Wants') }, { value: 'need', label: t('Needs') }, { value: 'income', label: t('Income') }, { value: 'transfer', label: t('Transfers') }]}
            />
            <label className="list-search">
              <Icon name="search" />
              <input type="search" placeholder={t('Search')} aria-label={t('Search transactions')} value={filter.search} maxLength={80} onChange={(e) => change({ search: e.target.value, week: null })} />
            </label>
          </div>
          {imported > 0 && (
            <p className="row import-waits" role="status">
              <span><b>{imported === 1 ? t('1 imported entry to check.') : t('{count} imported entries to check.', { count: countOf(imported) })}</b> {t('Check the dates, amounts and categories yourself.')}</span>
              <Link className="button" href={`${base}/import`}>{t('Check now')}</Link>
            </p>
          )}
          {account && <button type="button" className="button list-account" aria-label={t('Stop showing only {name}', { name: tName(account.name) })} onClick={() => change({ accountId: null })}>{t('Only {name}', { name: tName(account.name) })}<Icon name="close" /></button>}
          {view.deleted && <p className="hint is-good" role="status">{t('{name} was deleted.', { name: view.deleted })}</p>}

          {list.entries.length > 0 ? (
            <div key={`${month} ${view.turn} ${view.hasPages} ${filter.type} ${filter.week} ${filter.categoryId}`} className="stack entry-days" style={{ '--from': view.from }}>
              <EntryDays list={list} shown={shown} openId={view.openId} onOpen={(openId) => setView({ ...view, openId, deleted: null })} onClose={closeLine} onDeleted={(deleted) => setView((now) => ({ ...now, openId: null, at: Math.max(opened, 0), deleted }))} />
            </div>
          ) : (
            <section className="card nothing-here">
              <h2>{list.isFiltered ? t('Nothing matches these filters') : t('Nothing here yet')}</h2>
              <p className="sub">{list.isFiltered ? t('Clear them to see all of {month} again.', { month: monthName }) : t('What you log in {month} shows up here.', { month: monthName })}</p>
              {list.isFiltered ? <button type="button" className="button is-primary" onClick={clear}>{t('Clear filters')}</button> : <Link className="button is-primary" href={`${base}/add`}>{t('Add transaction')}</Link>}
            </section>
          )}

          {list.entries.length > 0 && (pages > 1 || list.isFiltered || !view.hasPages) && (
            <nav className="row list-pages" aria-label={t('Pages')}>
              <p className="row">
                <span className="sub" aria-live="polite">{pages === 1 ? countText(t, list.entries.length) : t('{first} to {last} of {count} entries', { first: page * perPage + 1, last: page * perPage + shown.length, count: list.entries.length })}</span>
                {view.hasPages || list.isFiltered ? (
                  <button type="button" className="button" onClick={() => show({ filter: ALL_ENTRIES, hasPages: false })}>{t('Show all entries')}</button>
                ) : (
                  <button type="button" className="button" onClick={() => show({ hasPages: true, at: 0 })}>{t('Show {count} per page', { count: perPage })}</button>
                )}
              </p>
              {pages > 1 && <Pager page={page} count={pages} onChange={(next) => show({ at: next * perPage, from: next < page ? -1 : 1, turn: view.turn + 1 })} />}
            </nav>
          )}
        </div>
        <aside className="stack list-totals" style={{ '--span': 4 }}>
          <ListTotal list={list} filter={filter} days={{ start: period.start, end: period.end < today ? period.end : today }} />
          <WeekTotals list={list} onChange={change} />
          <CategoryTotals list={list} filter={filter} onChange={change} />
        </aside>
      </Cards>
    </>
  )
}
