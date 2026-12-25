import { useMemo, useState } from 'react'
import { fileGroup, type ImportRow } from '@/domain/import/rows'
import { countOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { Dialog } from '@/ui/controls/dialog'
import { Picker } from '@/ui/controls/picker'
import { CategoryForm } from '../categories/category-form'
import { useSite } from '../site/site-provider'
import { Paged } from './paged'

type Props = { rows: ImportRow[]; categoryFor: Record<string, number>; onChoose: (group: string, id: number) => void }

/** Categories in the file that the site does not know. Each is chosen once, for all of its entries. */
export function CategoryGroups({ rows, categoryFor, onChoose }: Props) {
  const { t, tName } = useI18n()
  const { ledger } = useSite()
  const [adding, setAdding] = useState<ImportRow | null>(null)
  const all = useMemo(() => {
    const groups = new Map<string, ImportRow[]>()
    for (const row of rows.filter((row) => row.fileCategory).sort((a, b) => a.index - b.index)) {
      const group = fileGroup(row)
      if (!groups.get(group)?.push(row)) groups.set(group, [row])
    }
    return [...groups]
  }, [rows])
  // one that was chosen stays in the list, and in its place, so it can be changed
  const asks = all.filter(([group, same]) => same.some((row) => row.isUnsure) || categoryFor[group] !== undefined || (adding && fileGroup(adding) === group))
  if (!asks.length) return null
  return (
    <div className="import-groups">
      <h3>{t('Which category are these?')}</h3>
      <p className="sub note">{t('The site does not know these names from your file. Choose once, and every entry with that name follows.')}</p>
      <Paged items={asks}>
        {([group, same]) => {
          const { fileCategory: name, kind } = same[0]!
          return (
            <li key={group}>
              <span className="main"><b>{name}</b><small className="sub">{same.length === 1 ? t('1 entry') : t('{count} entries', { count: countOf(same.length) })}</small></span>
              <Picker
                label={t('Category for every {name}', { name })}
                value={categoryFor[group] ?? null}
                onChange={(id) => onChoose(group, id)}
                options={ledger.categories.filter((c) => c.kind === kind && !c.is_hidden).map((c) => ({ value: c.id, label: tName(c.name), emoji: c.emoji }))}
                action={{ label: t('Add new category'), onPick: () => setAdding(same[0]!) }}
              />
            </li>
          )
        }}
      </Paged>
      {adding && (
        <Dialog title={t('New category')} onClose={() => setAdding(null)}>
          {(close) => (
            <>
              <p className="sub">{t('Every {name} entry goes in it. The category stays even if you cancel the import.', { name: adding.fileCategory })}</p>
              <CategoryForm
                category={null}
                start={{ name: [...adding.fileCategory].slice(0, 40).join(''), kind: adding.kind }}
                onDone={(_, id) => {
                  if (id !== undefined) onChoose(fileGroup(adding), id)
                  close()
                }}
              />
            </>
          )}
        </Dialog>
      )}
    </div>
  )
}
