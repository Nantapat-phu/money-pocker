'use client'

import Link from 'next/link'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { limitIn, limitsIn, spendingUse, type LimitUse } from '@/domain/insights/limits'
import { BAHT, bahtTyped, sum, typedAmount } from '@/domain/money'
import type { Period } from '@/domain/periods'
import type { Category, Day, Ledger } from '@/domain/types'
import { baht } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { FormError } from '@/ui/controls/field'
import { HowTitle } from '@/ui/controls/how'
import { Stepper } from '@/ui/controls/stepper'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'
import { LimitMeter, LimitPill } from './limit-use'

const STEP = 50 * BAHT
const PAUSE = 900

export function MonthlyLimits({ period }: { period: Period }) {
  const { t } = useI18n()
  const { base, ledger } = useSite()
  const limits = limitsIn(ledger, period)
  const totals = (necessity: string) => {
    const rows = limits.filter((l) => l.category.necessity === necessity)
    return { spent: baht(sum(rows, (l) => l.spent)), limit: baht(sum(rows, (l) => l.limit ?? 0)) }
  }
  return (
    <section className="card is-roomy monthly-limits">
      <div className="row at-top">
        <HowTitle title={t('Monthly limits')}>
          <p>{t('What you spent this month next to its limit. You are told when a want reaches 80%, and when any category goes past its limit.')}</p>
          <p>{t('A new limit counts from this month on.')}</p>
        </HowTitle>
        <Link className="button" href={`${base}/settings#categories`}>{t('Edit categories')}</Link>
      </div>
      <p className="legend sub">
        <span><i className="dot is-want" />{t('Wants {spent} of {limit}', totals('want'))}</span>
        <span><i className="dot" />{t('Needs {spent} of {limit}', totals('need'))}</span>
        <span><i className="dot is-over" />{t('Over the limit')}</span>
      </p>
      <ul>
        <LimitRow use={spendingUse(ledger, period, null)} category={null} month={period.month} />
        {limits.map(({ category, isPaid, ...use }) => <LimitRow key={category.id} use={use} category={category} isPaid={isPaid} month={period.month} />)}
      </ul>
    </section>
  )
}

function LimitRow({ use, category, isPaid, month }: { use: LimitUse; category: Category | null; isPaid?: boolean; month: Day }) {
  const { t, tName } = useI18n()
  const name = category ? tName(category.name) : t('All spending')
  const isWant = category?.necessity === 'want'
  return (
    <li className={cx(!category && 'is-all')}>
      <b>{category && <span className="emoji" aria-hidden>{category.emoji}</span>}{name}</b>
      <span className="limit-spent"><span className="sub note">{t('{amount} spent', { amount: baht(use.spent) })}</span><LimitMeter use={use} isWant={isWant} /></span>
      <span className="limit-state"><LimitPill use={use} isPaid={isPaid} /></span>
      <LimitBox categoryId={category?.id ?? null} name={name} limit={use.limit} month={month} />
    </li>
  )
}

/** What is typed is saved when the user is done with it. A few presses on + are saved once, a moment after the last. */
function LimitBox({ categoryId, name, limit, month }: { categoryId: number | null; name: string; limit: number | null; month: Day }) {
  const { t } = useI18n()
  const { save, isSaving, clear, problem } = useSave()
  const [typed, setTyped] = useState<string | null>(null)
  const [due, setDue] = useState<'now' | 'soon' | null>(null)
  const running = useRef<Promise<Ledger | null>>(null)
  const text = typed ?? bahtTyped(limit ?? 0)
  const wrong = problem()

  const change = (value: string, when: typeof due) => {
    clear()
    setTyped(value)
    setDue(when)
  }
  const step = (direction: 1 | -1) => {
    // from what is saved, while the box has something that is not an amount
    const from = typedAmount(text) || (Number(text) === 0 ? 0 : (limit ?? 0))
    change(bahtTyped(Math.max(0, from + direction * STEP)), 'soon')
  }
  const saveNow = useEffectEvent(async () => {
    if (typed === null || !due) return
    setDue(null)
    // leaving the page does not wait for a save that is still on its way, so this one goes on from what that one saved
    const before = running.current
    const saving = (async () => {
      const saved = await before
      return save('setSpendingLimit', { categoryId, amount: typed, opened: saved ? limitIn(saved.spending_limits, categoryId, month) : limit })
    })()
    running.current = saving
    const isSaved = await saving
    if (running.current === saving) running.current = null
    if (isSaved) setTyped((now) => (now === typed ? null : now))
  })
  useEffect(() => {
    if (!due || isSaving) return
    const timer = setTimeout(saveNow, due === 'now' ? 0 : PAUSE)
    return () => clearTimeout(timer)
  }, [typed, due, isSaving])
  // nothing is lost by going somewhere else within that moment
  useEffect(() => {
    const onHide = () => document.hidden && void saveNow()
    document.addEventListener('visibilitychange', onHide)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      void saveNow()
    }
  }, [])

  return (
    <>
      <Stepper
        label={t('{name} limit, baht', { name })}
        lowerLabel={t('Lower the limit for {name}', { name })}
        raiseLabel={t('Raise the limit for {name}', { name })}
        value={text}
        isWrong={Boolean(wrong)}
        onChange={(value) => change(value, null)}
        onStep={step}
        onDone={() => typed !== null && setDue('now')}
      />
      <FormError>{wrong}</FormError>
    </>
  )
}
