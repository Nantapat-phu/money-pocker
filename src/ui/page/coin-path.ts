// How a thrown coin moves: sideways at one speed, and up and down under one gravity, as a real one does.
const GRAVITY = 2400 // px/s²
const STEPS = 28

export type CoinPath = { /** Milliseconds in the air. */ duration: number; /** Evenly spread in time, so straight lines between them look like a curve. */ points: { x: number; y: number }[] }

/** From 0, 0 up to `rise`, and then down to `drop` below the start and `side` next to it. */
export function coinPath({ side, rise, drop }: { side: number; rise: number; drop: number }): CoinPath {
  const speed = Math.sqrt(2 * GRAVITY * rise)
  const seconds = speed / GRAVITY + Math.sqrt((2 * (rise + drop)) / GRAVITY)
  const points = Array.from({ length: STEPS + 1 }, (_, i) => {
    const time = (seconds * i) / STEPS
    return { x: (side * i) / STEPS, y: (GRAVITY * time * time) / 2 - speed * time }
  })
  return { duration: seconds * 1000, points }
}
