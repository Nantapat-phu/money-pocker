'use client'

import { useState } from 'react'
import { useI18n } from '@/i18n/provider'
import type { Range } from '@/domain/reports/report'
import { ExportDialog } from './export-dialog'

type Props = { /** The days that are chosen at first. */ range: Range; label?: string }

/** Opens the window to download entries as Excel or a report as PDF. */
export function ExportButton({ range, label }: Props) {
  const { t } = useI18n()
  const [isOpen, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="button" aria-haspopup="dialog" onClick={() => setOpen(true)}>{label ?? t('Export')}</button>
      {isOpen && <ExportDialog range={range} onClose={() => setOpen(false)} />}
    </>
  )
}
