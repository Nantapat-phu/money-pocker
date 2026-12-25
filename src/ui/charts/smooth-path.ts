type Point = readonly [x: number, y: number]

/** A smooth line through points from left to right. It never goes above or below the points around it. */
export function smoothPath(points: Point[]): string {
  if (!points.length) return ''
  const slopes = points.slice(1).map(([x, y], i) => (y - points[i]![1]) / (x - points[i]![0]))
  const tangent = (i: number) => {
    const [before, after] = [slopes[i - 1] ?? slopes[i]!, slopes[i] ?? slopes[i - 1]!]
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after)
  }
  const at = (...numbers: number[]) => numbers.map((n) => n.toFixed(1)).join(' ')
  return `M${at(...points[0]!)}${points.slice(1).map(([x, y], i) => {
    const [fromX, fromY] = points[i]!
    const third = (x - fromX) / 3
    return `C${at(fromX + third, fromY + tangent(i) * third, x - third, y - tangent(i + 1) * third, x, y)}`
  }).join('')}`
}
