import { useState } from 'react'
import { accountBalances } from '@/domain/ledger/ledger'
import { baht } from '@/domain/money'
import type { Transaction } from '@/domain/types'
import { useI18n } from '@/i18n/provider'
import { Dialog } from '@/ui/controls/dialog'
import { AdjustBalance } from '../accounts/adjust-balance'
import { useSite } from '../site/site-provider'

/** A file holds entries, not what was in an account before the first one. So the user looks at the balances once. */
export function RealBalances({ batchId, entries }: { batchId: number; entries: Transaction[] }) {
  const { t, tName } = useI18n()
  const { ledger } = useSite()
  const [adjusting, setAdjusting] = useState<number | null>(null)
  const balances = accountBalances(ledger)
  const touched = new Set(entries.map((entry) => entry.account_id))
  const accounts = ledger.accounts.filter((account) => touched.has(account.id))
  const account = accounts.find((a) => a.id === adjusting)
  return (
    <section className="card">
      <h2>{t('Is this what you really have?')}</h2>
      <p className="sub note">{t('Money from before the first entry is not in the file. Check with your bank and put it right here.')}</p>
      <ul className="lines import-real">
        {accounts.map(({ id, name }) => (
          <li key={id}>
            <span className="main"><b>{tName(name)}</b><small>{baht(balances.get(id)!)}</small></span>
            <button type="button" className="button" aria-haspopup="dialog" aria-label={t('Adjust the balance of {name}', { name: tName(name) })} onClick={() => setAdjusting(id)}>{t('Adjust balance')}</button>
          </li>
        ))}
      </ul>
      {account && <Dialog title={t('Adjust the balance of {name}', { name: tName(account.name) })} onClose={() => setAdjusting(null)}>{(close) => <AdjustBalance batchId={batchId} account={account} balance={balances.get(account.id)!} onDone={close} />}</Dialog>}
    </section>
  )
}
