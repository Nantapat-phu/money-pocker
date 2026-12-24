'use client'

import { useT } from '@/i18n/provider'

export function OverviewPage() {
  const t = useT()
  return <header className="page-head"><h1>{t('Overview')}</h1></header>
}
