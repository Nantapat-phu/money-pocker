'use client'

import { useI18n } from '@/i18n/provider'
import { Icon } from '@/ui/icon'

const MOST = 7

/** All pages when there are a few. Otherwise the first, the last and those around the current one, with null for a gap. */
function pagesAround(page: number, count: number): (number | null)[] {
  const all = Array.from({ length: count }, (_, i) => i)
  if (count <= MOST) return all
  return all.filter((i) => i === 0 || i === count - 1 || Math.abs(i - page) <= 1).flatMap((i, at, kept) => (at && i - kept[at - 1]! > 1 ? [null, i] : [i]))
}

type Props = { page: number; count: number; onChange: (page: number) => void }
export function Pager({ page, count, onChange }: Props) {
  const { t } = useI18n()
  return (
    <div className="pager">
      <button type="button" className="round-button" aria-label={t('Previous page')} disabled={page === 0} onClick={() => onChange(page - 1)}><Icon name="left" /></button>
      {pagesAround(page, count).map((i, at) =>
        i === null ? <span key={`gap-${at}`} aria-hidden>…</span> : <button key={i} type="button" className="round-button" aria-label={t('Page {number}', { number: i + 1 })} aria-pressed={i === page} onClick={() => onChange(i)}>{i + 1}</button>,
      )}
      <button type="button" className="round-button" aria-label={t('Next page')} disabled={page === count - 1} onClick={() => onChange(page + 1)}><Icon name="right" /></button>
    </div>
  )
}
