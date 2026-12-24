import { afterAll, expect, test } from 'vitest'
import { as, asAdmin, closePool, newUser } from './client'

afterAll(closePool)

test('SET-06 a photo can be read and changed by its owner only', async () => {
  const [a, b] = [await newUser(), await newUser()]
  const add = (user: string | null, folder: string) => as(user, `insert into storage.objects (bucket_id, name) values ('avatars', $1)`, [`${folder}/photo.jpg`])
  await add(a, a)
  for (const visitor of [b, null]) {
    await expect(add(visitor, a.toUpperCase())).rejects.toThrow('row-level security')
    expect(await as(visitor, 'select * from storage.objects')).toHaveLength(0)
    expect((await as(visitor, 'delete from storage.objects')).count).toBe(0)
    expect((await as(visitor, `update storage.objects set name = 'taken.jpg'`)).count).toBe(0)
  }
  // nor can it be moved, to somebody else or to an inner folder
  for (const place of [b, `${a}/more`]) expect((await as(a, `update storage.objects set name = $1`, [`${place}/photo.jpg`])).count).toBe(0)
  expect(await as(a, 'select * from storage.objects')).toHaveLength(1)
  expect(await asAdmin('select public, file_size_limit from storage.buckets')).toEqual([{ public: false, file_size_limit: 200_000 }])
})
test('SET-18 nobody can fill the storage with photos', async () => {
  const user = await newUser()
  const add = (path: string) => as(user, `insert into storage.objects (bucket_id, name) values ('avatars', $1)`, [`${user}/${path}`])
  await expect(add('more/photo.jpg')).rejects.toThrow('row-level security')
  for (const n of [1, 2, 3, 4, 5]) await add(`${n}.jpg`)
  await expect(add('6.jpg')).rejects.toThrow('row-level security')
  await as(user, `delete from storage.objects where name like '%/1.jpg'`)
  await add('6.jpg')
})
