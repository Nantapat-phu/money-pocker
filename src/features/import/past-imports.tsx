import type { PastImport } from '@/domain/import/history'
import { cx } from '@/ui/cx'
import { useI18n } from '@/i18n/provider'
import { useImportWords } from './use-import-words'

/** The files that came in before. */
export function PastImports({ imports, onOpen }: { imports: PastImport[]; onOpen: (past: PastImport) => void }) {
  const { t } = useI18n()
  const words = useImportWords()
  return (
    <section className="card is-roomy import-past" style={{ '--span': 12 }}>
      <h2>{t('Your imports')}</h2>
      <p className="sub note">{t('Open one to change its entries, or to take the whole file back.')}</p>
      <ul className="lines">
        {imports.map((past) => (
          <li key={past.batch.id}>
            <span className="main"><b>{past.batch.file_name}</b><small className="sub">{words.cameIn(past.batch)}</small></span>
            <span className="held"><b>{words.count(past.entries.length)}</b><small className="sub">{words.days(past)}</small></span>
            <span className="state"><span className={cx('pill', past.waiting ? 'is-near' : 'is-good')}>{words.state(past)}</span></span>
            <button type="button" className="button" aria-label={t('Open {file}', { file: past.batch.file_name })} onClick={() => onOpen(past)}>{t('Open')}</button>
          </li>
        ))}
      </ul>
    </section>
  )
}
