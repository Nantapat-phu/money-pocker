'use client'

import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react'
import { useT } from '@/i18n/provider'
import { Icon } from '../icon'
import { usePopover } from '../hooks/use-popover'
import './how.css'

/** Time to move from the button to its text, in milliseconds. */
const PATIENCE = 200
/** The first text waits until the pointer stops. For a moment after one was open, the next is there at once. */
const FIRST_WAIT = 350
const STILL_WARM = 600
let lastClosed = -Infinity

/** A small button beside a number that says how it is worked out, when it is pointed at or pressed. It cannot be in a `<p>`. */
export function How({ of, label, children }: { /** The name of the number. */ of: string; /** What the button is called when it is not about a number. */ label?: string; children: ReactNode }) {
  const t = useT()
  const { isOpen, close, buttonProps, panelProps } = usePopover({ height: 220 })
  // opens or closes it soon, unless the pointer comes back or goes on
  const soon = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(soon.current), [])
  const isShown = () => panelProps.ref.current?.matches(':popover-open')
  const enter = (event: PointerEvent) => {
    clearTimeout(soon.current)
    if (event.pointerType !== 'mouse' || isShown()) return
    const isWarm = document.querySelector('.how-panel:popover-open') || performance.now() - lastClosed < STILL_WARM
    soon.current = setTimeout(() => {
      // a list or a calendar that is open somewhere else would close
      if (!document.querySelector(':popover-open:not(.how-panel)') && !isShown()) panelProps.ref.current?.showPopover()
    }, isWarm ? 0 : FIRST_WAIT)
  }
  const leave = (event: PointerEvent) => {
    clearTimeout(soon.current)
    if (event.pointerType !== 'mouse' || !isShown()) return
    soon.current = setTimeout(() => {
      lastClosed = performance.now()
      close()
    }, PATIENCE)
  }
  return (
    <span className="how" onPointerEnter={enter} onPointerLeave={leave} onBlur={(e) => e.relatedTarget && close()}>
      <button {...buttonProps} popoverTargetAction="show" aria-label={label ?? t('How it is worked out: {name}', { name: of })} aria-describedby={isOpen ? panelProps.id : undefined}><Icon name="info" /></button>
      <div {...panelProps} className="popover how-panel" role="tooltip">{isOpen && children}</div>
    </span>
  )
}

/** The title of a card with such a button. */
export const HowTitle = ({ title, children }: { title: string; children: ReactNode }) => <div className="how-title"><h2>{title}</h2><How of={title}>{children}</How></div>

/** Amounts that add up to the last one. */
export const HowSum = ({ rows }: { rows: (readonly [name: string, amount: string])[] }) => <dl className="how-sum">{rows.map(([name, amount]) => <div key={name}><dt>{name}</dt><dd>{amount}</dd></div>)}</dl>
