import type { CutPlan, Left, trySpending } from '@/domain/cut-plan'
import type { Outlook } from '@/domain/forecast'

/** What the cards with sliders share, so that they always say the same. */
export type Trial = {
  now: Outlook
  plan: CutPlan
  /** null is as usual. */
  left: Left | null
  onTry: (left: Left | null) => void
  tried: ReturnType<typeof trySpending>
}
export const planned = ({ wants }: CutPlan): Left => Object.fromEntries(wants.map((w) => [w.category.id, w.usual - w.cut]))
