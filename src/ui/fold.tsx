'use client'

import { motion, useIsPresent } from 'motion/react'
import type { ReactNode } from 'react'
import { cx } from './cx'
import { isCalm } from './motion'

const MOVE = { duration: 0.28, ease: [0.2, 0.8, 0.2, 1] as const }
// a function is asked when it starts to move, so never on the server
const FOLD = { shut: () => (isCalm() ? {} : { height: 0, opacity: 0, transition: MOVE }), open: { height: 'auto', opacity: 1, transition: MOVE } }

/** Opens from nothing and closes to nothing, inside an AnimatePresence, so that what is below moves along. */
export function Fold({ as, className, children }: { as: 'li' | 'div'; className?: string; children: ReactNode }) {
  const Part = as === 'li' ? motion.li : motion.div
  return <Part className={cx('fold', className)} inert={!useIsPresent()} variants={FOLD} initial="shut" animate="open" exit="shut">{children}</Part>
}
