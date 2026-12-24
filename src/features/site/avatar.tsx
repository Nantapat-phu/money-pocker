'use client'

import { useState } from 'react'
import { cx } from '@/ui/cx'
import { useSite } from './site-provider'

/** The photo of the user, or the first letter of their name. */
export function Avatar({ className }: { className?: string }) {
  const { display_name, photo_path } = useSite().ledger.profile
  const [broken, setBroken] = useState<string | null>(null)
  return (
    <span className={cx('avatar', className)} aria-hidden>
      {photo_path && photo_path !== broken ? (
        // the demo keeps the picture itself in place of its address
        // eslint-disable-next-line @next/next/no-img-element -- already 320 px, and private
        <img src={photo_path.startsWith('data:') ? photo_path : `/api/photo?at=${encodeURIComponent(photo_path)}`} alt="" onError={() => setBroken(photo_path)} />
      ) : (
        [...display_name][0]?.toUpperCase()
      )}
    </span>
  )
}
