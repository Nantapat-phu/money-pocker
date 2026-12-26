'use client'

import { useState, type FormEvent } from 'react'
import { RuleError } from '@/domain/errors'
import { bahtTyped, parseAmount, typedAmount } from '@/domain/money'
import { membersOf, PLAN_NAME_LENGTH } from '@/domain/calendar/plans'
import { splitPrice } from '@/domain/calendar/shares'
import type { Day, Subscription } from '@/domain/types'
import { bahtOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { Field, FormError } from '@/ui/controls/field'
import { useTyped } from '@/ui/controls/row-opener'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'
import { CategoryField, DayField, FormEnd, PaidFromField } from './plan-fields'
import { RemovePlan } from './remove-plan'
import { firstCategory, usePaidFrom } from './use-plan-form'

/** Names with commas between them. */
const peopleIn = (typed: string) => typed.split(',').map((name) => name.trim()).filter(Boolean)

export function SubscriptionForm({ plan, onDone, onRemove }: { plan?: Subscription; onDone: () => void; /** Given by a window, which has the title and the edges and asks in its own place. */ onRemove?: () => void }) {
  const { t } = useI18n()
  const { ledger } = useSite()
  const { save, isSaving, wrong, problem } = useSave()
  const [opened] = useState(plan)
  const [openedMembers] = useState(plan ? membersOf(plan.id, ledger) : [])
  const [name, setName] = useState(plan?.name ?? '')
  const [price, setPrice] = useState(plan ? bahtTyped(plan.price) : '')
  const [nextDueOn, setNextDueOn] = useState<Day | null>(plan?.next_due_on ?? null)
  const paidFrom = usePaidFrom(plan)
  const [categoryId, setCategoryId] = useState(plan?.category_id ?? firstCategory(ledger, 'Subscriptions', ledger.subscriptions))
  const [people, setPeople] = useState(openedMembers.map((m) => m.person).join(', '))
  const [shares, setShares] = useState<Record<string, string>>(Object.fromEntries(openedMembers.map((m) => [m.person, m.share_amount === null ? '' : bahtTyped(m.share_amount)])))
  const isInWindow = onRemove !== undefined
  const [isRemoving, setRemoving] = useState(false)
  const names = peopleIn(people)
  const members = names.map((person) => ({ person, share: shares[person] ?? '' }))

  const input = { name, price, nextDueOn: nextDueOn!, accountId: paidFrom.accountId, categoryId: categoryId!, members }
  const typed = useTyped(input)
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (opened ? await save('editSubscription', { ...input, opened, openedMembers }) : await save('addSubscription', input)) onDone()
  }
  return (
    <form className={cx(!isInWindow && 'form')} {...typed} onSubmit={submit} noValidate>
      {!isInWindow && <h3>{opened ? t('Edit {name}', { name: opened.name }) : t('New subscription')}</h3>}
      <div className="form-grid">
        <Field label={t('Name')} value={name} onChange={(e) => setName(e.target.value)} placeholder={t('Music plan')} maxLength={PLAN_NAME_LENGTH} error={wrong('name')} autoFocus />
        <Field label={t('Price a month, baht')} value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" maxLength={20} error={wrong('price')} />
        <DayField label={t('Next payment')} value={nextDueOn} onChange={setNextDueOn} error={wrong('nextDueOn')} />
        <PaidFromField paidFrom={paidFrom} wrong={wrong} />
        <CategoryField value={categoryId} onChange={setCategoryId} wrong={wrong} />
      </div>
      <Field className="is-below" label={t('Who shares it with you')} value={people} onChange={(e) => setPeople(e.target.value)} placeholder={t('Mint, Ploy')} maxLength={400} hint={t('Put commas between names. Leave it empty if only you use it.')} error={wrong('members') ?? wrong('person')} />
      {names.length > 0 && (
        <fieldset className="share-boxes">
          <legend className="sub note">{t('What each one pays, if it is not an equal split')}</legend>
          {names.map((person, i) => (
            <Field key={i} label={person} aria-label={t('What {person} pays, baht', { person })} value={shares[person] ?? ''} onChange={(e) => setShares({ ...shares, [person]: e.target.value })} placeholder={t('Equal')} inputMode="decimal" maxLength={20} />
          ))}
        </fieldset>
      )}
      <ShareNow price={price} members={members} />
      <FormError>{problem('name', 'price', 'nextDueOn', 'accountId', 'categoryId', 'members', 'person')}</FormError>
      <FormEnd remove={opened && { label: isInWindow ? t('Remove') : t('Remove subscription'), onClick: onRemove ?? (() => setRemoving(true)) }} onCancel={onDone} isSaving={isSaving}>{isInWindow ? t('Save changes') : t('Save subscription')}</FormEnd>
      {opened && isRemoving && <RemovePlan command="removeSubscription" plan={opened} onClose={() => setRemoving(false)} onRemoved={onDone} />}
    </form>
  )
}

/** What the user pays, as long as the numbers can be read. */
function ShareNow({ price, members }: { price: string; members: { person: string; share: string }[] }) {
  const { t } = useI18n()
  if (!typedAmount(price)) return null
  let text: string
  try {
    const { own } = splitPrice(typedAmount(price), members.map(({ person, share }) => ({ person, share_amount: share.trim() ? parseAmount(share) : null })))
    text = members.length ? t('Your share is {amount}, split in {count}.', { amount: bahtOf(own), count: members.length + 1 }) : t('Your share is {amount}.', { amount: bahtOf(own) })
  } catch (error) {
    if (!(error instanceof RuleError)) throw error
    text = t(error.message, error.params)
  }
  return <p className="form-note" aria-live="polite">{text}</p>
}
