import './segments.css'

const SEGMENTS = 20

/** A bar in pieces, filled up to a part between 0 and 1. A picture of a number that is written next to it. */
export function Segments({ part }: { part: number }) {
  const filled = Math.min(1, Math.max(0, part)) * SEGMENTS
  return (
    <div className="segments" aria-hidden>
      {Array.from({ length: SEGMENTS }, (_, i) => (
        <i key={i} style={{ '--delay': `${160 + i * 28}ms`, '--filled': `${Math.min(1, Math.max(0, filled - i)) * 100}%` }} />
      ))}
    </div>
  )
}
