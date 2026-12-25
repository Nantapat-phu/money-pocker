import type { Mood } from '@/domain/insights/mood'
import { brushOn } from './brush'
import { PICTURES, type Style, type Things } from './pictures'

const load = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error(`cannot load ${src}`))
    image.src = src
  })
// only the font itself: its stand-in is Arial, and waiting for that fails on devices that do not have it
const familyOf = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).split(',')[0]!

export type Drawn = { name: string; file: File; url: string }

/** Makes the pictures on this device. Nothing is sent anywhere. */
export async function drawPictures(style: Style, { mood, language, photo, name, ...things }: Pick<Things, 'wrap' | 'words'> & { mood: Mood; language: string; name: string; photo: string | null }): Promise<Drawn[]> {
  const [family, wordmark] = [familyOf('--font-anuphan'), familyOf('--font-gochi')]
  const [pocker, logo, face] = await Promise.all([
    load(`/pocker/${mood}.svg`),
    load('/logo.svg'),
    // a photo that is gone becomes the first letter of the name
    photo ? load(photo).catch(() => null) : null,
    ...[400, 500, 600].map((weight) => document.fonts.load(`${weight} 40px ${family}`, 'Aก฿')),
    document.fonts.load(`40px ${wordmark}`),
  ])
  return Promise.all(
    PICTURES[style].map(async ({ name: part, width, height, draw }, i) => {
      const canvas = Object.assign(document.createElement('canvas'), { width, height })
      draw(brushOn(canvas.getContext('2d')!, family, language), { ...things, who: { name, photo: face as HTMLImageElement | null }, pocker: pocker as HTMLImageElement, logo: logo as HTMLImageElement, wordmark })
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((made) => (made ? resolve(made) : reject(new Error('no picture'))), 'image/png'))
      const file = new File([blob], `money-pocker-${things.wrap.period.month.slice(0, 7)}-${style === 'one' ? part : `${i + 1}-${part}`}.png`, { type: 'image/png' })
      return { name: part, file, url: URL.createObjectURL(file) }
    }),
  )
}
