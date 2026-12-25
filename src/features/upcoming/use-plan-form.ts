import { useState } from 'react'
import { mainAccount } from '@/domain/ledger/accounts'
import type { Ledger } from '@/domain/types'
import { useI18n } from '@/i18n/provider'
import { useSite } from '../site/site-provider'

type Plan = { account_id: number; category_id: number }

/** Where a plan is paid from. When that account was removed it starts on the main one, and says why. */
export function usePaidFrom(plan?: Plan) {
  const { t, tName } = useI18n()
  const { ledger } = useSite()
  const [removed] = useState(() => ledger.accounts.find((a) => a.id === plan?.account_id && a.removed_at))
  const main = mainAccount(ledger.accounts)!
  const [accountId, setAccountId] = useState(plan && !removed ? plan.account_id : main.id)
  const hint = removed && accountId === main.id ? t('You removed {name}, so this starts on {account}.', { name: tName(removed.name), account: tName(main.name) }) : undefined
  return { accountId, setAccountId, hint }
}

/** The category of a new plan: the one its kind starts with, or the one the last plan of that kind used. */
export function firstCategory(ledger: Ledger, starter: string, plans: Plan[]): number | null {
  const offered = ledger.categories.filter((c) => c.kind === 'expense' && !c.is_hidden)
  const [used, named] = [offered.find((c) => c.id === plans.at(-1)?.category_id), offered.find((c) => c.name === starter)]
  return (used ?? named)?.id ?? null
}
