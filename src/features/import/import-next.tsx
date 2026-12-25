import Link from 'next/link'
import type { ReactNode } from 'react'
import { useI18n } from '@/i18n/provider'
import { useSite } from '../site/site-provider'

/** Where to go from a file that came in. */
export function ImportNext({ onMore, children }: { onMore: () => void; children?: ReactNode }) {
  const { t } = useI18n()
  const { base } = useSite()
  return (
    <section className="card import-next">
      <h2>{t('What next')}</h2>
      <Link className="button" href={`${base}/transactions`}>{t('See them in Transactions')}</Link>
      <button type="button" className="button" onClick={onMore}>{t('Import another file')}</button>
      {children}
    </section>
  )
}
