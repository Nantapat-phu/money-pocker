'use client'

import { useRef, type KeyboardEvent } from 'react'
import { useT } from '@/i18n/provider'
import { cx } from '../cx'
import { Icon } from '../icon'
import { usePopover } from '../hooks/use-popover'
import './picker.css'

export type Option<V> = { value: V; label: string; emoji?: string }
type Props<V> = { label: string; options: Option<V>[]; value: V | null; onChange: (value: V) => void; disabled?: boolean; errorId?: string; className?: string; /** One more line at the end, which stays in sight, such as to add a new one. */ action?: { label: string; onPick: () => void } }

const TYPING_PAUSE = 700
const optionsIn = (list: HTMLElement) => [...list.querySelectorAll<HTMLElement>('[role=option]')]

/** A list to choose one thing from, in the site's own look. Arrows, Home, End and typing the first letters work as in a normal list. */
export function Picker<V extends string | number>({ label, options, value, onChange, disabled, errorId, className, action }: Props<V>) {
  const t = useT()
  const { isOpen, close, buttonProps, panelProps } = usePopover({
    height: Math.min(340, options.length * 46 + (action ? 70 : 18)),
    asWideAsButton: true,
    onOpen: (list) => {
      const all = optionsIn(list)
      const start = all.find((item) => item.ariaSelected === 'true') ?? all[0]
      start?.focus({ preventScroll: true })
      start?.scrollIntoView({ block: 'nearest' })
    },
  })
  const typed = useRef({ text: '', at: 0 })
  const current = options.find((o) => o.value === value)

  const move = (event: KeyboardEvent<HTMLElement>) => {
    const all = optionsIn(event.currentTarget)
    const at = all.indexOf(document.activeElement as HTMLElement)
    const jump: Record<string, number> = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: all.length - 1 }
    let next = jump[event.key]
    if (next === undefined && event.key.length === 1 && event.key !== ' ' && !event.metaKey && !event.ctrlKey && !event.altKey) {
      const { text, at: last } = typed.current
      const words = event.timeStamp - last < TYPING_PAUSE ? text + event.key : event.key
      typed.current = { text: words, at: event.timeStamp }
      const from = words.length > 1 ? at : at + 1
      const found = options.findIndex((_, i) => options[(from + i) % options.length]!.label.toLowerCase().startsWith(words.toLowerCase()))
      if (found >= 0) next = (from + found) % options.length
    }
    if (event.key === 'Tab') close()
    if (next === undefined) return
    event.preventDefault()
    all[Math.max(0, Math.min(all.length - 1, next))]?.focus()
  }

  return (
    <div className={cx('picker', className)}>
      <button
        {...buttonProps}
        className="field-box picker-button"
        disabled={disabled}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={panelProps.id}
        aria-label={label}
        aria-invalid={Boolean(errorId)}
        aria-describedby={errorId}
        onKeyDown={(e) => {
          if (isOpen || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return
          e.preventDefault()
          panelProps.ref.current?.showPopover()
        }}
      >
        <span className={cx(!current && 'sub')}>{current ? <OptionText option={current} /> : t('Choose one')}</span>
        <Icon name="down" />
      </button>
      <div {...panelProps} className="popover picker-list" role="listbox" aria-label={label} onKeyDown={move}>
        {isOpen &&
          options.map((option) => (
            <button
              key={option.value}
              type="button"
              role="option"
              tabIndex={-1}
              aria-selected={option.value === value}
              onClick={() => {
                close()
                if (option.value !== value) onChange(option.value)
              }}
            >
              <OptionText option={option} />
              {option.value === value && <Icon name="check" />}
            </button>
          ))}
        {isOpen && action && (
          <button
            type="button"
            role="option"
            tabIndex={-1}
            aria-selected={false}
            className="picker-action"
            onClick={() => {
              close()
              action.onPick()
            }}
          >
            <span className="picker-text"><Icon name="plus" /><span>{action.label}</span></span>
          </button>
        )}
      </div>
    </div>
  )
}
const OptionText = ({ option }: { option: Option<unknown> }) => (
  <span className="picker-text">
    {option.emoji && <span className="emoji" aria-hidden>{option.emoji}</span>}
    <span>{option.label}</span>
  </span>
)
