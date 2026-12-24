import { msg } from '@/domain/errors'

const MOST_BYTES = 5_000_000
const SIDE = 320
/** How each kind of picture starts. The name and type of a file can say anything. */
const STARTS = [/^\xff\xd8\xff/, /^\x89PNG\r\n\x1a\n/, /^RIFF[^]{4}WEBP/]

/** What is wrong with a chosen file, or null. */
export async function photoProblem(file: File) {
  if (file.size > MOST_BYTES) return msg('That picture is over 5 MB. Choose a smaller one.')
  const start = String.fromCharCode(...new Uint8Array(await file.slice(0, 12).arrayBuffer()))
  return STARTS.some((kind) => kind.test(start)) ? null : msg('Choose a JPG, PNG or WebP picture.')
}

/** The middle of a picture as a small JPG, in a data address. Drawing it again also leaves out where it was taken. */
export async function smallPhoto(file: File): Promise<string> {
  const picture = new Image()
  picture.src = URL.createObjectURL(file)
  try {
    await picture.decode()
  } finally {
    URL.revokeObjectURL(picture.src)
  }
  const canvas = Object.assign(document.createElement('canvas'), { width: SIDE, height: SIDE })
  const context = canvas.getContext('2d')!
  const side = Math.min(picture.naturalWidth, picture.naturalHeight)
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, SIDE, SIDE)
  context.drawImage(picture, (picture.naturalWidth - side) / 2, (picture.naturalHeight - side) / 2, side, side, 0, 0, SIDE, SIDE)
  return canvas.toDataURL('image/jpeg', 0.86)
}
