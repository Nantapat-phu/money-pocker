'use client'

import { useRef, useState, type CSSProperties } from 'react'
import { cx } from './cx'
import { hop, throwCoinsFrom } from './motion'
import './brand.css'

const WORDS = ['Money', 'Pocker']

/** The logo and the site's name. The letters hop and both o's turn into coins when it is pointed at. */
export function Brand({ showName = false }: { showName?: boolean }) {
  const [happy, setHappy] = useState(false)
  const logo = useRef<HTMLSpanElement>(null)
  const cheer = (height: number) => {
    if (!happy && logo.current) hop(logo.current, height)
    setHappy(true)
  }
  let order = 0
  return (
    <span
      className={cx('brand', showName && 'shows-name', happy && 'is-happy')}
      onPointerEnter={(e) => e.pointerType === 'mouse' && cheer(8)}
      onPointerLeave={() => setHappy(false)}
      onFocus={() => cheer(8)}
      onBlur={() => setHappy(false)}
      onClick={(e) => {
        cheer(16)
        throwCoinsFrom(e.currentTarget.firstElementChild!, 5)
      }}
    >
      <span className="brand-logo" ref={logo}>
        {/* eslint-disable-next-line @next/next/no-img-element -- an SVG has nothing to optimise */}
        <img src="/logo.svg" alt="" width={64} height={52} />
        <svg className="brand-smile" aria-hidden viewBox="0 0 880 711">
          <ellipse cx="285" cy="460" rx="35" ry="47" fill="#e0623a" />
          <ellipse cx="567" cy="427" rx="35" ry="47" fill="#e0623a" />
          <path d="M246 476q36-58 78-8M528 443q36-58 78-8" fill="none" stroke="#1e1e17" strokeWidth="22" strokeLinecap="round" />
        </svg>
      </span>
      <span className="brand-name" aria-hidden>
        {WORDS.map((word) => (
          <span key={word}>
            {[...word].map((letter, i) => (
              <i key={i} className={cx(letter === 'o' && 'has-coin')} style={{ '--order': order++ } as CSSProperties}>
                {letter === 'o' ? <><b>o</b><u>฿</u></> : letter}
              </i>
            ))}
          </span>
        ))}
        <svg viewBox="0 0 300 16" preserveAspectRatio="none">
          <path d="M4 9C60 3 118 13 168 7s90-3 128 1" pathLength="1" />
        </svg>
      </span>
    </span>
  )
}
