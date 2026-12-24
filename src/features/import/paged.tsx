'use client'

import { useRef, useState, type ReactNode } from 'react'
import { countOf } from '@/i18n/format'
import { useT } from '@/i18n/provider'
import { Pager } from '../transactions/pager'

const PER_PAGE = 50

/** A long list, a page at a time. */
export function Paged<T>({ items, children }: { items: T[]; children: (item: T) => ReactNode }) {
  const t = useT()
  const [wanted, setPage] = useState(0)
  const list = useRef<HTMLUListElement>(null)
  const count = Math.max(1, Math.ceil(items.length / PER_PAGE))
  const page = Math.min(wanted, count - 1)
  return (
    <>
      <ul ref={list} className="lines">{items.slice(page * PER_PAGE, (page + 1) * PER_PAGE).map(children)}</ul>
      {count > 1 && (
        <nav className="row list-pages" aria-label={t('Pages')}>
          <p className="sub">{t('{first} to {last} of {count} entries', { first: countOf(page * PER_PAGE + 1), last: countOf(Math.min(items.length, (page + 1) * PER_PAGE)), count: countOf(items.length) })}</p>
          <Pager
            page={page}
            count={count}
            onChange={(next) => {
              setPage(next)
              list.current!.scrollIntoView({ block: 'start' })
            }}
          />
        </nav>
      )}
    </>
  )
}
