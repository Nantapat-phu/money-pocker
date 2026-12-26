'use client'

import { AnimatePresence, motion, MotionConfig } from 'motion/react'
import Link from 'next/link'
import { useEffect, useState, type KeyboardEvent } from 'react'
import { msg } from '@/domain/errors'
import { useT } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { Icon } from '@/ui/icon'
import { useIsCalm } from '@/ui/hooks/use-is-calm'
import { signIn } from './actions'
import type { Showcase as Data } from './showcase-data'
import { BalancesSlide, CalendarSlide, ContributionSlide, ForecastSlide, LatestSlide } from './slides'

const SLIDES = [
  { name: msg('Calendar'), Slide: CalendarSlide, look: '', title: msg('See which days cost you the most.'), text: msg('Money in and money out, day by day. Point at a day, or tap it, to see everything on it.') },
  { name: msg('Contribution'), Slide: ContributionSlide, look: 'is-dark on-dark', title: msg('See how much you log each day.'), text: msg('One square is one day. Brighter means more entries. Point at a square, or tap it, to see how many.') },
  { name: msg('Cards'), Slide: BalancesSlide, look: '', title: msg('Every card and account in one place.'), text: msg('Type in what you spend and see what is left on each one.') },
  { name: msg('Forecast'), Slide: ForecastSlide, look: 'is-orange on-dark', title: msg('Know early how the month will end.'), text: msg('See what you are likely to save, and how much to cut to reach your goal.') },
  { name: msg('Transactions'), Slide: LatestSlide, look: '', title: msg('Find where your money went.'), text: msg('Every entry keeps its name, category and account.') },
] // prettier-ignore
const PROBLEMS: Record<string, string> = {
  cancelled: msg('You stopped at Google, so nothing was made. You can try again any time.'),
  'sign-in': msg('Google could not sign you in. Please try again.'),
}
const SECONDS_EACH = 3
const EASE = [0.16, 1, 0.3, 1] as const
const slide = {
  enter: (way: number) => ({ x: 88 * way, opacity: 0 }),
  shown: { x: 0, opacity: 1, transition: { duration: 0.42, ease: EASE } },
  leave: (way: number) => ({ x: -56 * way, opacity: 0, transition: { duration: 0.17, ease: 'easeIn' as const } }),
}

/** The left side with the buttons, and five moving examples of what the site shows. */
export function Showcase({ data, next, problem }: { data: Data; next: string; problem?: string }) {
  const t = useT()
  const [{ index, way }, setShown] = useState({ index: 0, way: 1 })
  const [isPlaying, setPlaying] = useState(true)
  const [isHeld, setHeld] = useState(false)
  const moves = !useIsCalm() && isPlaying
  const go = (by: number) => setShown((s) => ({ index: (s.index + by + SLIDES.length) % SLIDES.length, way: by }))

  useEffect(() => {
    if (!moves || isHeld) return
    const timer = setInterval(() => document.hidden || go(1), SECONDS_EACH * 1000)
    return () => clearInterval(timer)
  }, [moves, isHeld, index])

  const onArrowKey = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    event.preventDefault()
    go(event.key === 'ArrowRight' ? 1 : -1)
  }
  const { Slide, look, title, text } = SLIDES[index]!

  return (
    <MotionConfig reducedMotion="user">
      <main className="sign-in-main">
        <div className="sign-in-side">
          <div className="sign-in-words" aria-live={moves ? 'off' : 'polite'} key={index}>
            <h1>{t(title)}</h1>
            <p className="sub">{t(text)}</p>
          </div>
          {problem && PROBLEMS[problem] && <p role="alert" className="sign-in-problem">{t(PROBLEMS[problem])}</p>}
          <div className="sign-in-buttons">
            <form action={signIn}>
              <input type="hidden" name="next" value={next} />
              <button className="button is-primary">{t('Continue with Google')}</button>
            </form>
            <Link className="button" href="/demo/overview" prefetch={false}><Icon name="play" />{t('Watch demo')}</Link>
          </div>
          <p className="sub note">{t('The demo opens the whole site with sample data. No sign-in needed.')}</p>
          <p className="sub note">
            {t('We never ask for card numbers or bank passwords.')}
            <span className="sign-in-links"><Link href="/privacy">{t('What we store')}</Link><Link href="/terms">{t('Terms')}</Link></span>
          </p>
        </div>

        <div
          className="showcase"
          onPointerEnter={(e) => e.pointerType === 'mouse' && setHeld(true)}
          onPointerLeave={() => setHeld(false)}
          onFocus={(e) => e.target.matches(':focus-visible') && setHeld(true)}
          onBlur={() => setHeld(false)}
        >
          <button type="button" className="showcase-arrow is-left" aria-label={t('Previous feature')} onClick={() => go(-1)} onKeyDown={onArrowKey}><Icon name="left" /></button>
          <section className={cx('showcase-panel', look)} aria-label={t('What you can do here, with sample data')}>
            <AnimatePresence custom={way} initial={false}>
              <motion.div key={index} className="slide" custom={way} variants={slide} initial="enter" animate="shown" exit="leave">
                <Slide data={data} />
              </motion.div>
            </AnimatePresence>
          </section>
          <button type="button" className="showcase-arrow is-right" aria-label={t('Next feature')} onClick={() => go(1)} onKeyDown={onArrowKey}><Icon name="right" /></button>
          <div className="showcase-foot">
            <div className="showcase-dots" role="group" aria-label={t('Features')} onKeyDown={onArrowKey}>
              {SLIDES.map(({ name }, i) => (
                <button key={name} type="button" aria-label={t(name)} aria-pressed={i === index} onClick={() => i !== index && setShown({ index: i, way: i < index ? -1 : 1 })}><i /></button>
              ))}
              <button type="button" className="showcase-play" aria-label={moves ? t('Stop moving on its own') : t('Move on its own')} onClick={() => setPlaying(!isPlaying)}>
                <Icon name={moves ? 'pause' : 'play'} />
              </button>
            </div>
            <span className="sub note">{t('Sample data')}</span>
          </div>
        </div>
      </main>
    </MotionConfig>
  )
}
