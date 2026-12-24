/** What `ml/train_name_model.py` writes: a logistic regression over groups of 1 to 3 characters. */
export type NameModelFile = { categories: string[]; base: number[]; groups: string[]; rarity: number[]; weights: number[][] }

const LONGEST = 3
const WEIGHT_STEP = 10 // the file has weights in tenths

/** The groups of characters inside each word, with a space on both sides, the way scikit-learn makes them. */
function groupsOf(name: string) {
  const counts = new Map<string, number>()
  for (const word of name.toLowerCase().split(/\s+/).filter(Boolean)) {
    const letters = [' ', ...word, ' ']
    for (let size = 1; size <= LONGEST; size++)
      for (let at = 0; at + size <= letters.length; at++) {
        const group = letters.slice(at, at + size).join('')
        counts.set(group, (counts.get(group) ?? 0) + 1)
      }
  }
  return counts
}

/** The most likely category for a name, and how sure the model is, from 0 to 1. */
export function sureness({ categories, base, groups, rarity, weights }: NameModelFile, name: string): { category: string; sureness: number } | null {
  const counts = groupsOf(name)
  const known = groups.flatMap((group, i) => (counts.has(group) ? [{ i, value: (1 + Math.log(counts.get(group)!)) * rarity[i]! }] : []))
  if (!known.length) return null
  const length = Math.hypot(...known.map((k) => k.value))
  const powers = categories.map((_, c) => Math.exp(base[c]! + known.reduce((total, { i, value }) => total + ((value / length) * weights[c]![i]!) / WEIGHT_STEP, 0)))
  const best = powers.indexOf(Math.max(...powers))
  return { category: categories[best]!, sureness: powers[best]! / powers.reduce((a, b) => a + b, 0) }
}
