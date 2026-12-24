type TextStyle = { x: number; y: number; width: number; size: number; color: string; weight?: 400 | 500 | 600; leading?: number; align?: 'left' | 'right'; /** The most lines it may take. It gets smaller to fit. */ lines?: number; font?: string }

/** Where a line may break. Thai has no spaces between words, so the browser finds them. */
function piecesOf(text: string, language: string): string[] {
  const pieces: string[] = []
  for (const { segment, isWordLike } of new Intl.Segmenter(language, { granularity: 'word' }).segment(text)) {
    // a full stop stays with the word before it, and an amount or a month such as พ.ย. stays in one piece
    if (!pieces.length || (isWordLike && !/[฿.(]$/.test(pieces.at(-1)!))) pieces.push(segment)
    else pieces[pieces.length - 1] += segment
  }
  return pieces
}

/** Draws words, boxes and pictures. `y` is always the top of a thing, and text answers with where it ends. */
export function brushOn(ctx: CanvasRenderingContext2D, family: string, language: string) {
  const widthOf = (text: string) => ctx.measureText(text.trimEnd()).width
  const linesOf = (pieces: string[], width: number) => {
    const lines: string[] = []
    for (const piece of pieces) {
      const line = lines.at(-1)
      if (line === undefined || widthOf(line + piece) > width) lines.push(piece)
      else lines[lines.length - 1] = line + piece
    }
    return lines
  }

  function text(words: string, { x, y, width, size, color, weight = 500, leading = 1.35, align = 'left', lines: most = 9, font = family }: TextStyle): number {
    const pieces = piecesOf(words, language)
    let lines: string[]
    for (let tries = 0; ; tries++) {
      ctx.font = `${weight} ${size}px ${font}`
      ctx.letterSpacing = `${size > 60 ? -size * 0.035 : 0}px`
      lines = linesOf(pieces, width)
      if ((lines.length <= most && lines.every((line) => widthOf(line) <= width)) || tries === 40) break
      size *= 0.95
    }
    ctx.fillStyle = color
    ctx.textAlign = align
    lines.forEach((line, i) => ctx.fillText(line.trimEnd(), align === 'right' ? x + width : x, y + size * (leading * i + leading / 2 + 0.33)))
    return y + size * leading * lines.length
  }
  function box(x: number, y: number, width: number, height: number, radius: number, color: string, edge?: { color: string; width: number }) {
    ctx.beginPath()
    ctx.roundRect(x, y, width, height, radius)
    ctx.fillStyle = color
    ctx.fill()
    if (!edge) return
    ctx.strokeStyle = edge.color
    ctx.lineWidth = edge.width
    ctx.stroke()
  }
  /** Keeps its shape. It can be tilted around its middle. */
  function picture(image: HTMLImageElement, x: number, y: number, width: number, tilt = 0): number {
    const height = (width * image.naturalHeight) / image.naturalWidth
    ctx.save()
    ctx.translate(x + width / 2, y + height / 2)
    ctx.rotate((tilt * Math.PI) / 180)
    ctx.drawImage(image, -width / 2, -height / 2, width, height)
    ctx.restore()
    return y + height
  }
  function round(image: HTMLImageElement, x: number, y: number, size: number) {
    const side = Math.min(image.naturalWidth, image.naturalHeight)
    ctx.save()
    ctx.beginPath()
    ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2)
    ctx.clip()
    ctx.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, x, y, size, size)
    ctx.restore()
  }
  return { text, box, picture, round, widthOf: (words: string, size: number, weight = 500, font = family) => {
    ctx.font = `${weight} ${size}px ${font}`
    ctx.letterSpacing = '0px'
    return widthOf(words)
  } } // prettier-ignore
}
export type Brush = ReturnType<typeof brushOn>
