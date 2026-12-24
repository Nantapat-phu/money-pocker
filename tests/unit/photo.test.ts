import { expect, test } from 'vitest'
import { photoProblem } from '@/features/profile/photo'

const MB = 1_000_000
const file = (start: number[] | string, size = 1000, type = 'image/jpeg') => {
  const bytes = new Uint8Array(size)
  bytes.set(typeof start === 'string' ? new TextEncoder().encode(start) : start)
  return new File([bytes], 'photo.jpg', { type })
}
const JPG = [0xff, 0xd8, 0xff, 0xe0]

test('SET-05 a photo is checked by what is inside it, and by size', async () => {
  const kind = 'Choose a JPG, PNG or WebP picture.'
  expect(await photoProblem(file(JPG, 5 * MB))).toBeNull()
  expect(await photoProblem(file(JPG, 5.1 * MB))).toBe('That picture is over 5 MB. Choose a smaller one.')
  expect(await photoProblem(file('GIF89a'))).toBe(kind)
  expect(await photoProblem(file('<svg xmlns="http://www.w3.org/2000/svg">'))).toBe(kind)
  expect(await photoProblem(file('only words'))).toBe(kind)
  expect(await photoProblem(file([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBeNull()
  expect(await photoProblem(file('RIFF1234WEBPVP8 '))).toBeNull()
  expect(await photoProblem(file('RIFF1234WAVEfmt '))).toBe(kind)
})
