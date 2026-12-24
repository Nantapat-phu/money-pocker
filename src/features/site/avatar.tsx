'use client'

import { useState } from 'react'
import { cx } from '@/ui/cx'
import { useSite } from './site-provider'

/** The demo keeps the picture itself in place of its address. */
export const photoAddress = (path: string) => (path.startsWith('data:') ? path : `/api/photo?at=${encodeURIComponent(path)}`)

/** The photo of the user, or the first letter of their name. */
export function Avatar({ className }: { className?: string }) {
  const { display_name, photo_path } = useSite().ledger.profile
  const [broken, setBroken] = useState<string | null>(null)
  return (
    <span className={cx('avatar', className)} aria-hidden>
      {photo_path && photo_path !== broken ? (
        // eslint-disable-next-line @next/next/no-img-element -- already 320 px, and private
        <img src={photoAddress(photo_path)} alt="" onError={() => setBroken(photo_path)} />
      ) : (
        [...display_name][0]?.toUpperCase()
      )}
    </span>
  )
}
