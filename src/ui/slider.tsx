'use client'

import type { KeyboardEvent } from 'react'
import './slider.css'

type Props = { label: string; value: number; min?: number; max: number; step: number; /** Where the steps count from, such as the usual amount. */ from?: number; text: string; disabled?: boolean; onChange: (value: number) => void }

/** An amount to drag. The browser's own steps start at the lowest value, so they are worked out here. */
export function Slider({ label, value, min = 0, max, step, from = 0, text, disabled, onChange }: Props) {
  const move = (to: number) => onChange(Math.min(max, Math.max(min, from + Math.round((to - from) / step) * step)))
  const onKeyDown = (event: KeyboardEvent) => {
    const steps = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[event.key]
    if (!steps) return
    event.preventDefault()
    move(value + steps * step)
  }
  return <input className="slider" type="range" min={min} max={max} step="any" value={value} aria-label={label} aria-valuetext={text} disabled={disabled} onChange={(e) => move(Number(e.target.value))} onKeyDown={onKeyDown} />
}
