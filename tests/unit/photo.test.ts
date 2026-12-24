import { expect, test, vi } from 'vitest'
import { photoProblem } from '@/features/profile/photo'
import { replacePhoto } from '@/lib/photos'

const { files, saveChanges } = vi.hoisted(() => ({
  files: { upload: vi.fn(async (path: string) => ({ error: path ? null : 'no name' })), remove: vi.fn(async (paths: string[]) => ({ error: paths.length ? null : 'none' })), list: vi.fn() },
  saveChanges: vi.fn(),
}))
vi.mock('server-only', () => ({}))
vi.mock('@/lib/supabase/server', () => ({ userClient: async () => ({ storage: { from: () => files } }) }))
vi.mock('@/lib/user-ledger', () => ({ loadLedger: async () => ({ profile: { photo_path: 'me/now.jpg' } }), saveChanges }))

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

test('SET-19 files that stayed behind are cleared away before the next photo', async () => {
  const photo = `data:image/jpeg;base64,${Buffer.from(JPG).toString('base64')}`
  files.list.mockResolvedValue({ data: [{ name: 'now.jpg' }, { name: 'lost.jpg' }] })
  // the answer got lost, so the new photo can be the one in use: nothing more may be deleted
  saveChanges.mockRejectedValueOnce(new Error('no answer'))
  await expect(replacePhoto({ id: 'me', email: '' }, photo)).rejects.toThrow('no answer')
  expect(files.remove.mock.calls).toEqual([[['me/lost.jpg']]])
  files.list.mockResolvedValue({ data: [{ name: 'now.jpg' }] })
  const path = await replacePhoto({ id: 'me', email: '' }, photo)
  expect(files.upload.mock.calls[1]![0]).toBe(path)
  expect(files.remove.mock.calls).toEqual([[['me/lost.jpg']], [['me/now.jpg']]])
})
