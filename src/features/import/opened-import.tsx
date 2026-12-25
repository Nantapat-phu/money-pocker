import { baht } from '@/domain/money'
import type { PastImport } from '@/domain/import/history'
import { countOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { Cards } from '@/ui/page/cards'
import { ImportedEntries } from './imported-entries'
import { ImportNext } from './import-next'
import { UndoImport } from './undo-import'
import { useImportWords } from './use-import-words'

type Props = { past: PastImport; onUndone: () => void; onMore: () => void }

/** A file from before, that was checked already. */
export function OpenedImport({ past, onUndone, onMore }: Props) {
  const { t } = useI18n()
  const words = useImportWords()
  const { batch, entries } = past
  return (
    <Cards>
      <section className="import-banner is-past">
        <div className="main"><h2>{words.cameIn(batch)}</h2><p>{t('Undo takes out all of its entries, also the ones you changed.')}</p></div>
        <UndoImport batch={batch} count={entries.length} onUndone={onUndone} />
      </section>
      <section className="card is-roomy" style={{ '--span': 8 }}>
        <h2 className="import-title">{words.count(entries.length)}</h2>
        <p className="sub">{t('Change the category here, or press Edit for the rest.')}</p>
        <ImportedEntries entries={entries} />
      </section>
      <div className="stack" style={{ '--span': 4 }}>
        <section className="card is-roomy is-dark import-after">
          <h2>{t('In this file')}</h2>
          <p className="sub">{t('Spending')}</p>
          <p className="huge">{baht(past.spent)}</p>
          <dl>
            <div className="row"><dt className="sub">{t('Income')}</dt><dd>{baht(past.received)}</dd></div>
            <div className="row"><dt className="sub">{t('Entries')}</dt><dd>{countOf(entries.length)}</dd></div>
          </dl>
        </section>
        <ImportNext onMore={onMore} />
      </div>
    </Cards>
  )
}
