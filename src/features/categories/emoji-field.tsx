'use client'

import { useId, useRef, useState } from 'react'
import { useT } from '@/i18n/provider'
import { Icon } from '@/ui/icon'
import { moveInGrid } from '@/ui/controls/move-in-grid'
import { EMOJI } from './emoji'

/** The emoji of a category, and a panel to search for another one. */
export function EmojiField({ value, onChange }: { value: string; onChange: (emoji: string) => void }) {
  const t = useT()
  const id = useId()
  const [isOpen, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const button = useRef<HTMLButtonElement>(null)
  const wanted = search.trim().toLowerCase()
  const groups = EMOJI.map(({ title, emoji }) => ({ title, emoji: emoji.filter(([, words]) => !wanted || `${words} ${t(words)}`.toLowerCase().includes(wanted)) })).filter((g) => g.emoji.length)
  const count = groups.reduce((n, g) => n + g.emoji.length, 0)
  const close = () => {
    setOpen(false)
    setSearch('')
    button.current?.focus()
  }
  return (
    <>
      <div className="field">
        <span aria-hidden>{t('Emoji')}</span>
        <button ref={button} type="button" className="field-box emoji-button" aria-expanded={isOpen} aria-controls={id} aria-label={t('Emoji, choose another')} onClick={() => (isOpen ? close() : setOpen(true))}>
          <span className="emoji" aria-hidden>{value}</span>
          <Icon name="down" />
        </button>
      </div>
      {isOpen && (
        <div
          id={id}
          className="emoji-panel"
          role="group"
          aria-label={t('Choose an emoji')}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              // a window around the form stays open
              e.preventDefault()
              close()
            }
            // Enter in the search box would save the whole form
            if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault()
          }}
        >
          <div className="emoji-search">
            <label className="field-box"><Icon name="search" /><input type="search" placeholder={t('Search emoji, like coffee')} aria-label={t('Search emoji')} value={search} onChange={(e) => setSearch(e.target.value)} autoFocus /></label>
            <span className="sub note" aria-live="polite">{count ? t('{count} to choose from', { count }) : t('No match. Try another word.')}</span>
          </div>
          <div className="emoji-groups" onKeyDown={(e) => moveInGrid(e, 6)}>
            {groups.map(({ title, emoji }) => (
              <div key={title}>
                <h4>{t(title)}</h4>
                <div>
                  {emoji.map(([symbol, words]) => (
                    <button
                      key={symbol}
                      type="button"
                      title={t(words)}
                      aria-label={t(words)}
                      aria-pressed={symbol === value}
                      onClick={() => {
                        onChange(symbol)
                        close()
                      }}
                    >
                      {symbol}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  )
}
