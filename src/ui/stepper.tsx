'use client'

import type { KeyboardEvent } from 'react'
import './stepper.css'

type Props = { label: string; lowerLabel: string; raiseLabel: string; value: string; isWrong?: boolean; onChange: (value: string) => void; /** One step up or down. */ onStep: (direction: 1 | -1) => void; /** The user is done with it. */ onDone: () => void }

/** A number to type, or to change with a button on each side. */
export function Stepper({ label, lowerLabel, raiseLabel, value, isWrong, onChange, onStep, onDone }: Props) {
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter') onDone()
    const direction = event.key === 'ArrowUp' ? 1 : event.key === 'ArrowDown' ? -1 : null
    if (!direction) return
    event.preventDefault()
    onStep(direction)
  }
  return (
    <span className="stepper" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && onDone()}>
      <button type="button" aria-label={lowerLabel} onClick={() => onStep(-1)}>−</button>
      <input inputMode="decimal" autoComplete="off" maxLength={14} aria-label={label} aria-invalid={isWrong} value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={onKeyDown} />
      <button type="button" aria-label={raiseLabel} onClick={() => onStep(1)}>+</button>
    </span>
  )
}
