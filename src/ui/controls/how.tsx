'use client'

import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react'
import { useT } from '@/i18n/provider'
import { Icon } from '../icon'
import { usePopover } from '../hooks/use-popover'
import './how.css'

/** Time to move from the button to its text, in milliseconds. */
const PATIENCE = 200

/** A small button beside a number that says how it is worked out, when it is pointed at or pressed. It cannot be in a `<p>`. */
export function How({ of, children }: { /** The name of the number. */ of: string; children: ReactNode }) {
  const t = useT()
  const { isOpen, close, buttonProps, panelProps } = usePopover({ height: 220 })
  const leaving = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(leaving.current), [])
  const enter = (event: PointerEvent) => {
    clearTimeout(leaving.current)
    // what is open somewhere else would close
    if (event.pointerType === 'mouse' && !document.querySelector(':popover-open')) panelProps.ref.current?.showPopover()
  }
  const leave = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') leaving.current = setTimeout(close, PATIENCE)
  }
  return (
    <span className="how" onPointerEnter={enter} onPointerLeave={leave} onBlur={(e) => e.relatedTarget && close()}>
      <button {...buttonProps} popoverTargetAction="show" aria-label={t('How it is worked out: {name}', { name: of })} aria-describedby={isOpen ? panelProps.id : undefined}><Icon name="info" /></button>
      <div {...panelProps} className="popover how-panel" role="tooltip">{isOpen && children}</div>
    </span>
  )
}

/** The title of a card with such a button. */
export const HowTitle = ({ title, children }: { title: string; children: ReactNode }) => <div className="how-title"><h2>{title}</h2><How of={title}>{children}</How></div>

/** Amounts that add up to the last one. */
export const HowSum = ({ rows }: { rows: (readonly [name: string, amount: string])[] }) => <dl className="how-sum">{rows.map(([name, amount]) => <div key={name}><dt>{name}</dt><dd>{amount}</dd></div>)}</dl>
