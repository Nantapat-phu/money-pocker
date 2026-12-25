'use client'

import { useRef, useState, type FormEvent } from 'react'
import { msg } from '@/domain/errors'
import { outlook } from '@/domain/insights/forecast'
import { baht, bahtTyped, parseAmount } from '@/domain/money'
import type { Satang } from '@/domain/types'
import { useI18n } from '@/i18n/provider'
import { Field, FieldGroup, FormError } from '@/ui/controls/field'
import { Icon } from '@/ui/icon'
import { coinsFrom } from '@/ui/motion'
import { Picker } from '@/ui/controls/picker'
import { useSite } from '../site/site-provider'
import { useDraft } from '../site/use-draft'

const OCCUPATIONS = { student: msg('Student'), working: msg('Working'), both: msg('Both') }
const amountIn = (typed: string): Satang | null => {
  try {
    return parseAmount(typed, { allowZero: true })
  } catch {
    return null
  }
}

export function AboutYou() {
  const { t } = useI18n()
  const { ledger, today } = useSite()
  const { profile, paydays } = ledger
  const { form, changed, setChanged, change, submit, isSaving, isSaved, wrong, problem } = useDraft({
    name: profile.display_name,
    occupation: profile.occupation as string,
    goal: bahtTyped(profile.saving_goal),
    paydays: paydays.map((p) => p.day),
  })
  const [day, setDay] = useState('')
  const dayBox = useRef<HTMLInputElement>(null)
  const days = [...form.paydays].sort((a, b) => a - b)
  const newDay = Number(day)
  const isDay = Number.isInteger(newDay) && newDay >= 1 && newDay <= 31
  const isThere = days.includes(newDay)
  const withNewDay = isDay && !isThere ? { ...changed, paydays: [...days, newDay] } : changed
  const addDay = () => {
    if (!isDay || isThere) return
    setChanged(withNewDay)
    setDay('')
  }
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const coins = coinsFrom(event.currentTarget.querySelector('.is-primary')!)
    // what is wrong with a day stands under it
    if (day && !isDay) return dayBox.current?.focus()
    if (!(await submit('saveProfile', { input: withNewDay }))) return
    setDay('')
    coins(12)
  }
  const goal = amountIn(form.goal)
  const saving = Math.round(outlook(ledger, today).saving)

  return (
    <form className="card about-you" style={{ '--span': 7 }} onSubmit={save} noValidate>
      <h2>{t('About you')}</h2>
      <div className="about-fields">
        <Field label={t('Name shown in the app')} value={form.name} onChange={(e) => change({ name: e.target.value })} error={wrong('name')} />
        <FieldGroup label={t('I am a')} error={wrong('occupation')}>
          {(errorId) => <Picker label={t('I am a')} errorId={errorId} value={form.occupation} onChange={(occupation) => change({ occupation })} options={Object.entries(OCCUPATIONS).map(([value, label]) => ({ value, label: t(label) }))} />}
        </FieldGroup>
        <Field label={t('Monthly saving goal, baht')} value={form.goal} onChange={(e) => change({ goal: e.target.value })} inputMode="decimal" error={wrong('goal')} />
      </div>
      <fieldset className="paydays">
        <legend className="sub note">{t('Money usually arrives on')}</legend>
        {days.map((d) => (
          <span key={d} className="payday">
            {t('Day {day}', { day: d })}
            <button type="button" aria-label={t('Remove day {day}', { day: d })} onClick={() => change({ paydays: days.filter((other) => other !== d) })}><Icon name="close" /></button>
          </span>
        ))}
        <input
          ref={dayBox}
          className="field-box"
          aria-label={t('Day of the month')}
          placeholder={t('Day 1 to 31')}
          inputMode="numeric"
          autoComplete="off"
          value={day}
          onChange={(e) => setDay(e.target.value.replace(/\D/g, '').slice(0, 2))}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || !day) return
            e.preventDefault()
            addDay()
          }}
        />
        <button type="button" className="button" disabled={!isDay || isThere} onClick={addDay}>{t('Add day')}</button>
      </fieldset>
      <p className="sub note" role="status">
        {day && isThere ? t('That day is already there.') : day && !isDay ? t('Choose a day from 1 to 31.') : days.length ? t('These days are marked in your Upcoming calendar.') : t('No day set. Add one or more.')}
      </p>
      {goal !== null && (
        <p className="sub pace">
          {saving < 0
            ? t('You are on pace to spend {amount} more than comes in this month.', { amount: baht(-saving) })
            : saving >= goal
              ? t('You are on pace to save {amount} this month, so this goal is within reach.', { amount: baht(saving) })
              : t('You are on pace to save {amount} this month, {short} short of this goal.', { amount: baht(saving), short: baht(goal - saving) })}
        </p>
      )}
      <FormError>{problem('name', 'occupation', 'goal')}</FormError>
      <div className="card-end">
        <button className="button is-primary" disabled={isSaving}>{isSaved ? t('Saved') : t('Save profile')}</button>
      </div>
    </form>
  )
}
