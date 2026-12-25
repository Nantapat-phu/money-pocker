import { activeAccounts } from '@/domain/ledger/accounts'
import { useI18n } from '@/i18n/provider'
import { useState } from 'react'
import { FieldGroup } from '@/ui/controls/field'
import { Picker } from '@/ui/controls/picker'
import { useSite } from '../site/site-provider'

type Props = { label: string; value: number; onChange: (id: number) => void; error?: string; hint?: string; /** An entry that is there already may stay on an account that was removed. */ keepsFirst?: boolean }

export function AccountField({ label, value, onChange, error, hint, keepsFirst = false }: Props) {
  const { tName } = useI18n()
  const { ledger } = useSite()
  const [first] = useState(value)
  const accounts = [...activeAccounts(ledger.accounts), ...ledger.accounts.filter((a) => keepsFirst && a.removed_at && a.id === first)]
  return (
    <FieldGroup label={label} error={error} hint={hint}>
      {(errorId) => <Picker label={label} errorId={errorId} value={value} onChange={onChange} options={accounts.map((a) => ({ value: a.id, label: tName(a.name) }))} />}
    </FieldGroup>
  )
}
