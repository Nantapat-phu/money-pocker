'use client'

import { useState } from 'react'
import type { ImportBatch } from '@/domain/types'
import { countOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { Dialog } from '@/ui/controls/dialog'
import { FormError } from '@/ui/controls/field'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'

type Props = { batch: ImportBatch; /** How many entries are left of the file. */ count: number; onUndone: () => void }

/** Takes everything that came in with a file out again, after asking. */
export function UndoImport({ batch, count, onUndone }: Props) {
  const { t } = useI18n()
  const { ledger } = useSite()
  const { save, isSaving, problem } = useSave()
  const [isAsking, setAsking] = useState(false)
  const isAdjusted = ledger.transactions.some((e) => e.import_batch_id === batch.id && e.kind === 'adjustment')
  return (
    <>
      <button type="button" className="button" disabled={isSaving} onClick={() => setAsking(true)}>{t('Undo the import')}</button>
      {isAsking && (
        <Dialog title={t('Undo the import?')} onClose={() => setAsking(false)}>
          {(close) => (
            <>
              <p className="sub">{count === 1 ? t('The entry from {file} is deleted, also if you changed it.', { file: batch.file_name }) : t('All {count} entries from {file} are deleted, also the ones you changed.', { count: countOf(count), file: batch.file_name })} {isAdjusted && `${t('The balances you put right here go back too.')} `}{t('Everything else stays.')}</p>
              <FormError>{problem()}</FormError>
              <div className="form-end">
                <button type="button" className="button" onClick={close} autoFocus>{t('Cancel')}</button>
                <button type="button" className="button is-danger" disabled={isSaving} onClick={async () => (await save('undoImport', { id: batch.id })) && onUndone()}>{t('Undo the import')}</button>
              </div>
            </>
          )}
        </Dialog>
      )}
    </>
  )
}
