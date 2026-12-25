import { addDays } from '../dates'
import type { Day } from '../types'

/** Something big that will change: the terms, what is stored, a price, a feature that goes away. */
export interface Notice { posted: Day; starts: Day; text: string }

/** The terms promise at least this many days between a notice and the change. */
export const NOTICE_DAYS = 7
/** Someone who comes back after the change still gets to read about it. */
const STAYS_DAYS = 30

export const noticesOn = (notices: readonly Notice[], today: Day) =>
  notices.filter((notice) => notice.posted <= today && today <= addDays(notice.starts, STAYS_DAYS))
