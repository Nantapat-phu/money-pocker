'use client'

import { useSlidingPill } from '../hooks/use-sliding-pill'
import './segmented.css'

type Props<V> = { label: string; options: { value: V; label: string; disabled?: boolean; /** The class of a dot before the words, when the choice has a colour. */ dot?: string }[]; /** null when nothing is chosen yet. */ value: V | null; onChange: (value: V) => void; disabled?: boolean }

/** A few choices next to each other, with one of them on. */
export function Segmented<V extends string | number>({ label, options, value, onChange, disabled }: Props<V>) {
  const row = useSlidingPill<HTMLDivElement>(value)
  return (
    <div ref={row} className="segmented" role="group" aria-label={label}>
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={option.value === value} disabled={disabled || option.disabled} onClick={() => onChange(option.value)}>
          {option.value === value && <i className="slides" />}
          <span>{option.dot && <i className={option.dot} />}{option.label}</span>
        </button>
      ))}
    </div>
  )
}
