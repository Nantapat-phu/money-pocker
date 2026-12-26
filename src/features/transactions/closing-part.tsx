'use client'

import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import type { Transaction } from '@/domain/types'
import { isCalm } from '@/ui/motion'
import { SiteAsItWas, useSite } from '../site/site-provider'

const NOTHING = { opacity: 0, height: 0, marginBottom: 0, paddingTop: 0, paddingBottom: 0, borderTopWidth: 0 }
/** It fades first, and then what is below moves up. */
const CLOSE = { ...NOTHING, transition: { delay: 0.14, duration: 0.24, ease: [0.2, 0.8, 0.2, 1] as const, opacity: { duration: 0.18 } } }
/** Not left out, because the library only looks at an exit that was there from the start. */
const AT_ONCE = {}

/**
 * A part of the list, inside an AnimatePresence. It closes when its entries are deleted. When a filter leaves them out it is gone at once.
 * While it closes it shows what it showed before, because a form cannot do without its entry.
 */
export function ClosingPart({ as, entries, className, children }: { as: 'li' | 'section'; entries: Transaction[]; className?: string; children: ReactNode }) {
  const { ledger } = useSite()
  const isDeleted = !ledger.transactions.some(({ id }) => entries.some((entry) => entry.id === id))
  const Part = as === 'li' ? motion.li : motion.section
  return (
    <Part className={className} inert={isDeleted} style={isDeleted ? { overflow: 'clip' } : undefined} exit={isDeleted && !isCalm() ? CLOSE : AT_ONCE}>
      <SiteAsItWas isKept={isDeleted}>{children}</SiteAsItWas>
    </Part>
  )
}
