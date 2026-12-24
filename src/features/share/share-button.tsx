'use client'

import { useState } from 'react'
import type { Period } from '@/domain/periods'
import { useI18n } from '@/i18n/provider'
import { ShareDialog } from './share-dialog'

/** Opens the window that turns a month into pictures. */
export function ShareButton({ period }: { period: Period }) {
  const { t } = useI18n()
  const [isOpen, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="button" aria-haspopup="dialog" onClick={() => setOpen(true)}>{t('Share')}</button>
      {isOpen && <ShareDialog period={period} onClose={() => setOpen(false)} />}
    </>
  )
}
