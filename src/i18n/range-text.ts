import { monthOf } from '@/domain/dates'
import type { Day } from '@/domain/types'
import type { DateFormats } from './format'
import type { Translate } from './translate'

/** 2 to 8 Nov, or 28 Oct to 3 Nov. */
export function rangeText(t: Translate, dates: DateFormats, { start, end }: { start: Day; end: Day }, isLong = false) {
  const text = isLong ? dates.long : dates.short
  if (start === end) return text(start)
  return t('{from} to {to}', { from: monthOf(start) === monthOf(end) ? Number(start.slice(8)) : text(start), to: text(end) })
}
