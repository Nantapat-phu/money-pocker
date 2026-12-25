'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { cx } from '../cx'

/** The cards of a page. What moves when it appears waits until it is in sight, so a chart further down does not grow unseen. */
export function Cards({ className, children }: { className?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const waiting = new Map<Element, Animation[]>()
    const start: IntersectionObserverCallback = (seen, watch) => {
      for (const { target, isIntersecting } of seen) {
        const animations = waiting.get(target)!
        if (isIntersecting) {
          animations.forEach((animation) => animation.play())
          watch.unobserve(target)
        } else
          for (const animation of animations) {
            // stopped for good, for example on paper
            if (animation.playState === 'idle') continue
            animation.pause()
            // a card shows at once, the parts of a chart still follow each other
            animation.currentTime = target.parentElement === box.current ? Number(animation.effect!.getTiming().delay) : 0
          }
      }
    }
    // a card a little before it is in sight, so that scrolling does not run into an empty one, and what is inside when it is seen
    const cards = new IntersectionObserver(start, { rootMargin: '0px 0px 15% 0px' })
    const parts = new IntersectionObserver(start)
    for (const animation of box.current!.getAnimations({ subtree: true })) {
      const target = (animation.effect as KeyframeEffect).target!
      waiting.set(target, [...(waiting.get(target) ?? []), animation])
    }
    waiting.forEach((_, target) => (target.parentElement === box.current ? cards : parts).observe(target))
    return () => {
      cards.disconnect()
      parts.disconnect()
      waiting.forEach((animations) => animations.forEach((animation) => animation.playState === 'paused' && animation.play()))
    }
  }, [])
  return <div ref={box} className={cx('cards arrive', className)}>{children}</div>
}
