import type { Due } from '@/domain/schedule'
import { useI18n } from '@/i18n/provider'
import { useSite } from '../site/site-provider'

/** What a payment is called on the screen, and one more thing about it. */
export function useDueText() {
  const { t, tName } = useI18n()
  const { loans, installments } = useSite().ledger
  return ({ kind, id, name, isIncome, payment }: Due): { name: string; about: string } => {
    if (kind === 'loan') return { name: isIncome ? t('{person} pays you back', { person: name }) : t('Pay back {person}', { person: name }), about: loans.find((l) => l.id === id)?.reason ?? t('Borrow and lend') }
    if (kind === 'installment') return { name, about: t('Payment {n} of {count}', { n: payment!, count: installments.find((plan) => plan.id === id)!.payment_count }) }
    if (kind === 'payday') return { name: t('Payday'), about: t('Money in') }
    return { name: tName(name), about: kind === 'subscription' ? t('Subscription') : kind === 'card' ? t('Card bill') : t('Every month') }
  }
}
