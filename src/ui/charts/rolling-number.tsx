'use client'

import { animate } from 'motion'
import { useLayoutEffect, useRef } from 'react'
import { isCalm } from '../motion'

type Props = { value: number; format: (value: number) => string; /** Counts up from 0 when it first appears. */ fromZero?: boolean }

/** A number that rolls to its new value. Without motion it only changes. */
export function RollingNumber({ value, format, fromZero = false }: Props) {
  const element = useRef<HTMLSpanElement>(null)
  const shown = useRef(fromZero ? 0 : value)
  useLayoutEffect(() => {
    const from = shown.current
    if (from === value) return
    if (isCalm()) {
      shown.current = value
      return
    }
    const show = (n: number) => {
      shown.current = n
      if (element.current) element.current.textContent = format(n)
    }
    show(from)
    const rolling = animate(from, value, { duration: 0.45, ease: 'easeOut', onUpdate: show })
    return () => rolling.stop()
    // a new way of writing the same number does not need to roll
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])
  return <span ref={element}>{format(value)}</span>
}
