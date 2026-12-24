'use client'

import { motion } from 'motion/react'
import { useId } from 'react'
import './segmented.css'

type Props<V> = { label: string; options: { value: V; label: string; disabled?: boolean; /** The class of a dot before the words, when the choice has a colour. */ dot?: string }[]; value: V; onChange: (value: V) => void; disabled?: boolean }

/** A few choices next to each other, with one of them on. */
export function Segmented<V extends string | number>({ label, options, value, onChange, disabled }: Props<V>) {
  const id = useId()
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={option.value === value} disabled={disabled || option.disabled} onClick={() => onChange(option.value)}>
          {option.value === value && <motion.i layoutId={id} transition={{ type: 'spring', stiffness: 420, damping: 32 }} />}
          <span>{option.dot && <i className={option.dot} />}{option.label}</span>
        </button>
      ))}
    </div>
  )
}
