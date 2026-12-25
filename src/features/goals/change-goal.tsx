'use client'

import { useState, type FormEvent } from 'react'
import type { CutPlan } from '@/domain/insights/cut-plan'
import { lessADay, type Outlook } from '@/domain/insights/forecast'
import { BAHT, bahtTyped, typedAmount } from '@/domain/money'
import { baht } from '@/i18n/format'
import { useT } from '@/i18n/provider'
import { Field, FormError } from '@/ui/controls/field'
import { coinsFrom } from '@/ui/motion'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'

/** Changes the goal, and says at once if it can be reached this month. */
export function ChangeGoal({ now, plan, onDone }: { now: Outlook; plan: CutPlan; onDone: () => void }) {
  const t = useT()
  const { ledger } = useSite()
  const { save, isSaving, wrong, problem } = useSave()
  const [goal, setGoal] = useState(ledger.profile.saving_goal ? bahtTyped(ledger.profile.saving_goal) : '')
  const amount = typedAmount(goal)
  const missing = amount - now.saving
  const saving = baht(now.saving)
  const perDay = lessADay(missing, now.daysLeft)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const coins = coinsFrom(event.currentTarget.querySelector('.is-primary')!)
    if (!(await save('saveProfile', { goal }))) return
    coins(12)
    onDone()
  }
  return (
    <form className="card is-roomy change-goal" onSubmit={submit} noValidate>
      <h2>{t('Change my goal')}</h2>
      <div>
        <Field label={t('Save each month, baht')} value={goal} onChange={(e) => setGoal(e.target.value)} inputMode="decimal" maxLength={14} error={wrong('goal')} autoFocus />
        <p aria-live="polite">
          {!amount
            ? t('Enter how much you want to save.')
            : missing < BAHT / 2
              ? t('You are on pace to save {saving}, so you reach this one.', { saving })
              : missing <= plan.free && perDay
                ? t('You are on pace to save {saving}. This needs {amount} less a day on wants.', { saving, amount: baht(perDay) })
                : t('You are on pace to save {saving}. This is out of reach this month, but it can be your goal for the next one.', { saving })}
        </p>
      </div>
      <FormError>{problem('goal')}</FormError>
      <div className="form-end">
        <button type="button" className="button" onClick={onDone}>{t('Cancel')}</button>
        <button className="button is-primary" disabled={isSaving}>{t('Save goal')}</button>
      </div>
    </form>
  )
}
