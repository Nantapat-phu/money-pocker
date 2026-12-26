import type { Transaction } from '@/domain/types'
import { change } from '@/domain/ledger/ledger'
import { bahtOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { useSite } from '../site/site-provider'
import { useEntryName } from './use-entry-name'

/** Entries without a category get a sign of their own. */
const OTHER_EMOJI: Partial<Record<Transaction['kind'], string>> = { transfer: '💸', loan_in: '🤝', loan_out: '🤝', adjustment: '⚖️' }

/** Everything a line about an entry shows. A transfer has no sign, because the money stays with the user. */
export function useEntryAbout() {
  const { t, tName } = useI18n()
  const { ledger } = useSite()
  const entryName = useEntryName()
  const accountName = (id: number | null) => tName(ledger.accounts.find((a) => a.id === id)?.name ?? '')
  return (entry: Transaction) => {
    const category = ledger.categories.find((c) => c.id === entry.category_id)
    const amount = change(entry)
    return {
      name: entryName(entry),
      emoji: category?.emoji ?? OTHER_EMOJI[entry.kind],
      isWant: category?.necessity === 'want',
      about: category ? tName(category.name) : entry.kind === 'transfer' ? t('Transfer') : entry.kind === 'adjustment' ? t('Balance adjustment') : t('Borrow and lend'),
      account: entry.kind === 'transfer' ? t('{from} to {to}', { from: accountName(entry.account_id), to: accountName(entry.to_account_id) }) : accountName(entry.account_id),
      amount: entry.kind === 'transfer' ? bahtOf(entry.amount) : `${amount > 0 ? '+' : ''}${bahtOf(amount)}`,
      isIn: entry.kind === 'income',
    }
  }
}
