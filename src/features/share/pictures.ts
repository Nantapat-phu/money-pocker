import type { Wrap } from '@/domain/reports/wrap'
import type { Brush } from './brush'
import type { Words } from './words'

export type Who = { name: string; photo: HTMLImageElement | null }
export type Things = { wrap: Wrap; words: Words; who: Who; pocker: HTMLImageElement; logo: HTMLImageElement; wordmark: string }
export type Picture = { name: string; width: number; height: number; draw: (brush: Brush, things: Things) => void }

const INK = '#1e1e17', PAGE = '#f6f6f6', PAPER = '#ffffff', ORANGE = '#c2461f', BRIGHT = '#e0623a', PINK = '#f0b8a3', PALE = '#fce9e1', GREEN = '#1f6b43', RED = '#7f2b0f', DIM = '#4a4a42', LATER = '#2b2b24', GREY = '#5f5f5a' // prettier-ignore
const W = 1080, H = 1920, PAD = 84, IN = W - PAD * 2 // prettier-ignore

/** Whose money it is, on every picture. */
function person(brush: Brush, { name, photo }: Who, x: number, y: number, width: number, color: string, size = 84) {
  if (photo) brush.round(photo, x, y, size)
  else {
    const letter = ([...name][0] ?? '').toUpperCase()
    const isDark = color === PAPER
    brush.box(x, y, size, size, size / 2, isDark ? PAPER : INK)
    brush.text(letter, { x: x + (size - brush.widthOf(letter, size * 0.48, 600)) / 2, y: y + size * 0.176, width: size, size: size * 0.48, weight: 600, color: isDark ? INK : PAPER })
  }
  brush.text(name, { x: x + size + 24, y: y + size * 0.2, width: width - size - 24, size: size * 0.46, weight: 600, color, lines: 1, leading: 1.3 })
}
function brand(brush: Brush, { logo, wordmark }: Things, x: number, y: number, color: string) {
  brush.picture(logo, x, y, 88)
  brush.text('Money Pocker', { x: x + 108, y: y - 2, width: 400, size: 54, weight: 400, color, font: wordmark })
}
/** What is the same on the five tall pictures. Answers with where the title ends. */
function start(brush: Brush, things: Things, background: string, color: string, label: string, title: string, lines = 3): number {
  brush.box(0, 0, W, H, 0, background)
  person(brush, things.who, PAD, 100, IN, color)
  const under = brush.text(label, { x: PAD, y: 236, width: IN, size: 38, color, lines: 1 })
  return brush.text(title, { x: PAD, y: under + 18, width: IN, size: 112, weight: 600, color, leading: 1.06, lines })
}
/** One square for each day. What took the most is white, the rest is stronger the more was spent. */
function calendar(brush: Brush, { calendar, offset, top, end }: Wrap, x: number, y: number, width: number, { gap, ratio = 1, hasNumbers }: { gap: number; ratio?: number; hasNumbers: boolean }): number {
  const side = (width - gap * 6) / 7
  const height = side * ratio
  const most = Math.max(1, ...calendar.filter(({ day }) => !top.some((one) => one.day === day)).map(({ spent }) => spent))
  calendar.forEach(({ day, spent }, i) => {
    const isTop = top.some((one) => one.day === day)
    const background = isTop ? PAPER : day > end ? LATER : !spent ? DIM : spent > most * 0.66 ? BRIGHT : spent > most * 0.33 ? PINK : '#8c6a5e'
    const [left, up] = [x + ((i + offset) % 7) * (side + gap), y + Math.floor((i + offset) / 7) * (height + gap)]
    brush.box(left, up, side, height, side * 0.22, background, isTop ? { color: BRIGHT, width: side * 0.07 } : undefined)
    if (!hasNumbers) return
    const color = isTop || background === BRIGHT || background === PINK ? INK : day > end ? '#8f8f88' : PAPER
    brush.text(String(Number(day.slice(8))), { x: left, y: up + 12, width: side - 18, size: 32, color, align: 'right' })
  })
  const rows = Math.ceil((calendar.length + offset) / 7)
  return y + rows * height + (rows - 1) * gap
}

const FIVE: Picture[] = [
  {
    name: 'start', width: W, height: H,
    draw(brush, things) {
      const { words, who, pocker } = things
      brush.box(0, 0, W, H, 0, ORANGE)
      person(brush, who, PAD, 100, IN, PAPER)
      const under = brush.text(words.when, { x: PAD, y: 236, width: IN, size: 38, color: PAPER, lines: 1 })
      const title = brush.text(words.cover.title, { x: PAD, y: under + 24, width: IN, size: 200, weight: 600, color: PAPER, leading: 0.98, lines: 3 })
      brush.text(words.cover.text, { x: PAD, y: title + 36, width: 700, size: 44, color: PAPER })
      brush.picture(pocker, 290, H - 900, 940, -7)
    },
  },
  {
    name: 'most', width: W, height: H,
    draw(brush, things) {
      const { most } = things.words
      const title = start(brush, things, PAGE, INK, most.label, most.name, 2)
      const share = brush.text(most.share, { x: PAD - 16, y: title + 10, width: IN, size: 420, weight: 600, color: ORANGE, leading: 1, lines: 1 })
      let y = brush.text(most.text, { x: PAD, y: share + 16, width: IN, size: 44, color: INK, lines: 3 }) + 44
      for (const [i, { emoji, name, value, size }] of most.rows.entries()) {
        brush.text(emoji, { x: PAD, y: y + 6, width: 70, size: 46, color: INK, lines: 1 })
        brush.text(name, { x: PAD + 74, y: y + 10, width: 280, size: 40, color: INK, lines: 1 })
        brush.box(PAD + 374, y + 14, Math.max(16, 350 * size), 44, 12, i ? INK : BRIGHT)
        brush.text(value, { x: PAD + 734, y: y + 10, width: IN - 734, size: 40, weight: 600, color: INK, align: 'right', lines: 1 })
        y += 86
      }
      brand(brush, things, PAD, H - 150, INK)
    },
  },
  {
    name: 'days', width: W, height: H,
    draw(brush, things) {
      const { days } = things.words
      const title = start(brush, things, INK, PAPER, days.label, days.title)
      const under = calendar(brush, things.wrap, PAD, title + 60, IN, { gap: 14, hasNumbers: true })
      brush.text(days.text, { x: PAD, y: under + 44, width: IN, size: 44, color: PAPER, lines: 5 })
      brand(brush, things, PAD, H - 150, PAPER)
    },
  },
  {
    name: 'often', width: W, height: H,
    draw(brush, things) {
      const { often } = things.words
      let y = start(brush, things, PALE, INK, often.label, often.title) + 60
      const sizes = [300, 190, 140]
      for (const [i, { count, text }] of often.rows.entries()) {
        const size = sizes[i]!
        brush.box(PAD, y, IN, 3, 0, INK)
        const wide = Math.max(370, brush.widthOf(count, size, 600))
        const end = brush.text(count, { x: PAD - size * 0.03, y: y + 10, width: 560, size, weight: 600, color: i ? INK : ORANGE, leading: 1.06, lines: 1 })
        brush.text(text, { x: PAD + wide + 40, y: end - size * 0.18 - 72, width: IN - wide - 40, size: 54, color: INK, lines: 1 })
        y = end + 14
      }
      brush.picture(things.pocker, 620, H - 560, 520)
      brand(brush, things, PAD, H - 150, INK)
    },
  },
  {
    name: 'kept', width: W, height: H,
    draw(brush, things) {
      const { kept, compared } = things.words
      const isGood = things.wrap.saved > 0
      let y = start(brush, things, isGood ? GREEN : RED, PAPER, kept.label, kept.title, 2)
      if (kept.share) y = brush.text(kept.share, { x: PAD - 16, y: y + 10, width: IN, size: 420, weight: 600, color: PAPER, leading: 1, lines: 1 })
      y = brush.text(kept.text, { x: PAD, y: y + 24, width: IN, size: 48, color: PAPER, lines: 3 })
      if (compared) y = brush.text(compared, { x: PAD, y: y + 14, width: IN, size: 48, color: PAPER, lines: 2 })
      if (kept.pill) {
        const width = brush.widthOf(kept.pill, 42, 600)
        brush.box(PAD, y + 40, width + 72, 92, 46, PAPER)
        brush.text(kept.pill, { x: PAD + 36, y: y + 57, width: width + 10, size: 42, weight: 600, color: GREEN, lines: 1 })
      }
      brush.picture(things.pocker, 470, H - 830, 620)
      brand(brush, things, PAD, H - 150, PAPER)
    },
  },
] // prettier-ignore

const ONE: Picture = {
  name: 'month', width: W, height: 1350,
  draw(brush, things) {
    const { words, who, wrap, pocker } = things
    const { most, days, kept } = words
    const [LEFT, SECOND, WIDE, NARROW, R] = [60, 604, 520, 416, 40]
    brush.box(0, 0, W, 1350, 0, PAGE)
    person(brush, who, LEFT, 56, 660, INK, 72)
    const under = brush.text(words.when, { x: LEFT, y: 146, width: 660, size: 34, color: GREY, lines: 1 })
    brush.text(words.cover.title, { x: LEFT, y: under + 4, width: 690, size: 92, weight: 600, color: INK, leading: 1.04, lines: 2 })
    brush.picture(pocker, 780, 44, 250)

    const share = (x: number, width: number, background: string, heading: string, value: string | null, text: string) => {
      brush.box(x, 400, width, 316, R, background)
      brush.text(heading, { x: x + 36, y: 424, width: width - 72, size: 34, color: PAPER, lines: 1 })
      if (value) brush.text(value, { x: x + 30, y: 470, width: width - 66, size: 156, weight: 600, color: PAPER, leading: 1, lines: 1 })
      brush.text(text, { x: x + 36, y: value ? 624 : 500, width: width - 72, size: 30, color: PAPER, lines: 2, leading: 1.25 })
    }
    share(LEFT, WIDE, ORANGE, most.heading, most.share, most.text)
    share(SECOND, NARROW, wrap.saved > 0 ? GREEN : INK, kept.title, kept.share, kept.text)
    if (kept.pill) {
      const width = brush.widthOf(kept.pill, 28, 600) + 48
      brush.box(W - LEFT - width - 24, 358, width, 56, 28, PAPER, { color: GREEN, width: 5 })
      brush.text(kept.pill, { x: W - LEFT - width, y: 367, width, size: 28, weight: 600, color: GREEN, lines: 1 })
    }

    brush.box(LEFT, 736, WIDE, 494, R, INK)
    brush.text(days.title, { x: LEFT + 36, y: 762, width: WIDE - 72, size: 34, color: PAPER, lines: 1 })
    const rows = Math.ceil((wrap.calendar.length + wrap.offset) / 7)
    calendar(brush, wrap, LEFT + 36, 832, WIDE - 72, { gap: 8, ratio: rows > 5 ? 0.92 : 1.06, hasNumbers: false })

    brush.box(SECOND, 736, NARROW, 494, R, PAPER)
    brush.text(most.list, { x: SECOND + 36, y: 762, width: NARROW - 72, size: 34, color: INK, lines: 1 })
    most.rows.forEach(({ emoji, name, value }, i) => {
      const y = 826 + i * 63
      const room = brush.widthOf(value, 31, 600)
      brush.text(emoji, { x: SECOND + 36, y: y + 4, width: 50, size: 33, color: INK, lines: 1 })
      brush.text(name, { x: SECOND + 88, y: y + 5, width: NARROW - 72 - 52 - room - 16, size: 31, color: INK, lines: 1 })
      brush.text(value, { x: SECOND + 36, y: y + 5, width: NARROW - 72, size: 31, weight: 600, color: INK, align: 'right', lines: 1 })
    })
    brand(brush, things, LEFT, 1254, INK)
    if (words.compared) brush.text(words.compared, { x: 540, y: 1268, width: W - 60 - 540, size: 31, color: GREY, align: 'right', lines: 1 })
  },
} // prettier-ignore

export const PICTURES = { five: FIVE, one: [ONE] }
export type Style = keyof typeof PICTURES
