import { mainAccount } from '@/domain/ledger/accounts'
import { membersOf } from '@/domain/calendar/plans'
import { paymentsLeft, type Due } from '@/domain/calendar/schedule'
import { bahtOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { useSite } from '../site/site-provider'

/** What a payment is called on the screen, one more thing about it, and a sentence that explains it. */
export function useDueText() {
  const { t, tName } = useI18n()
  const { ledger } = useSite()
  const accountName = (id: number | undefined) => tName((ledger.accounts.find((a) => a.id === id) ?? mainAccount(ledger.accounts)!).name)

  return ({ kind, id, name, isIncome, payment, status }: Due): { name: string; about: string; detail: string } => {
    switch (kind) {
      case 'loan': {
        const reason = ledger.loans.find((l) => l.id === id)?.reason
        const rule = isIncome ? t('Money coming back is not income.') : t('Paying back is not spending.')
        return { name: isIncome ? t('{person} pays you back', { person: name }) : t('Pay back {person}', { person: name }), about: reason ?? t('Borrow and lend'), detail: reason ? t('{names}. {rest}', { names: reason, rest: rule }) : rule }
      }
      case 'installment': {
        const plan = ledger.installments.find((p) => p.id === id)!
        const about = t('Payment {n} of {count}', { n: payment!, count: plan.payment_count })
        return { name, about, detail: status === 'paid' ? about : t('{payment}. {amount} is left in total.', { payment: about, amount: bahtOf(paymentsLeft(plan, ledger) * plan.payment_amount) }) }
      }
      case 'subscription': {
        const [plan, friends] = [ledger.subscriptions.find((s) => s.id === id)!, membersOf(id, ledger).length]
        return { name, about: t('Subscription'), detail: friends ? t('Your share of {price}, split in {count}.', { price: bahtOf(plan.price), count: friends + 1 }) : t('Only you use this.') }
      }
      case 'card':
        return { name: tName(name), about: t('Card bill'), detail: t('Paid from {account}. A transfer, so not counted as spending again.', { account: accountName(undefined) }) }
      case 'payday':
        return { name: t('Payday'), about: t('Money in'), detail: t('Your pay arrives in {account}.', { account: accountName(undefined) }) }
      case 'bill':
        return { name: tName(name), about: t('Every month'), detail: t('Every month, paid from {account}.', { account: accountName(ledger.bills.find((b) => b.id === id)?.account_id) }) }
    }
  }
}
