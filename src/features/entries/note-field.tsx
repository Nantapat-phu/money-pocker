import { NOTE_LENGTH } from '@/domain/ledger/entries'
import { useT } from '@/i18n/provider'
import { AreaField } from '@/ui/controls/field'

type Props = { value: string; error?: string; className?: string; onChange: (note: string) => void }

/** What the user wants to remember about an entry. It grows with what is typed. */
export function NoteField({ value, error, className, onChange }: Props) {
  const t = useT()
  return <AreaField className={className} label={t('Note, optional')} placeholder={t('Anything you want to remember')} rows={2} maxLength={NOTE_LENGTH} value={value} error={error} onChange={(e) => onChange(e.target.value)} />
}
