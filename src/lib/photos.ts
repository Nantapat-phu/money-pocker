import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { userClient } from './supabase/server'
import { loadLedger, saveChanges, type User } from './user-ledger'

const BUCKET = 'avatars'
const JPG = /^data:image\/jpeg;base64,([\w+/]+=*)$/

/** Replaces the photo of the user. Returns where the new one is, or null when there is none now. */
export async function replacePhoto(user: User, photo: string | null): Promise<string | null> {
  const files = (await userClient()).storage.from(BUCKET)
  const old = (await loadLedger())?.profile.photo_path
  // files that an earlier change could not clear away take up the few places there are
  const { data } = await files.list(user.id)
  const leftovers = (data ?? []).map((file) => `${user.id}/${file.name}`).filter((name) => name !== old)
  if (leftovers.length) await files.remove(leftovers)
  let path: string | null = null
  if (photo !== null) {
    const bytes = Buffer.from(JPG.exec(photo)?.[1] ?? '', 'base64')
    if (bytes.readUIntBE(0, 3) !== 0xffd8ff) throw new Error('Not a JPG.')
    // a new name each time, so a browser never shows the old photo from its cache
    path = `${user.id}/${crypto.randomUUID()}.jpg`
    const { error } = await files.upload(path, bytes, { contentType: 'image/jpeg' })
    if (error) throw error
  }
  // when this fails it can be saved all the same, so the new file stays until the next change
  await saveChanges([{ op: 'update', table: 'profiles', match: {}, set: { photo_path: path }, count: 1 }])
  if (old) await files.remove([old])
  return path
}

export async function removeAllPhotos(admin: SupabaseClient, user: User) {
  const files = admin.storage.from(BUCKET)
  const { data, error } = await files.list(user.id)
  if (error) throw error
  if (!data.length) return
  const removed = await files.remove(data.map((file) => `${user.id}/${file.name}`))
  if (removed.error) throw removed.error
}

export async function photoAt(path: string): Promise<Blob | null> {
  return (await (await userClient()).storage.from(BUCKET).download(path)).data
}
