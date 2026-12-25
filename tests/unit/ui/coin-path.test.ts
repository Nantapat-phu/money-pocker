import { expect, test } from 'vitest'
import { coinPath } from '@/ui/page/coin-path'

test('WEB-22 a coin flies in one smooth arc', () => {
  const { duration, points } = coinPath({ side: 140, rise: 200, drop: 250 })
  expect(duration).toBeGreaterThan(700)
  expect(duration).toBeLessThan(1200)
  expect(points[0]).toEqual({ x: 0, y: 0 })
  expect(points.at(-1)!.x).toBeCloseTo(140)
  expect(points.at(-1)!.y).toBeCloseTo(250)
  // the highest of the points can be half a step beside the real top
  expect(Math.min(...points.map(({ y }) => y))).toBeLessThan(-198)

  const steps = points.slice(1).map(({ x, y }, i) => ({ x: x - points[i]!.x, y: y - points[i]!.y }))
  const faster = steps.slice(1).map(({ y }, i) => y - steps[i]!.y)
  for (const { x } of steps) expect(x).toBeCloseTo(5)
  // no jolt at the top or before the end: it speeds up by the same amount in every step
  for (const change of faster) expect(change).toBeCloseTo(faster[0]!)
})
