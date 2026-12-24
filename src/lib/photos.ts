import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { userClient } from './supabase/server'
import { loadLedger, saveChanges, type User } from './user-ledger'

const BUCKET = 'avatars'
const JPG = /^data:image\/jpeg;base64,([\w+/]+=*)$/

/** Replaces the photo of the user. Returns where the new one is, or null when there is none now. */
export async function replacePhoto(user: User, photo: string | null): Promise<string | null> {
  const files = (await userClient()).storage.from(BUCKET)
  let path: string | null = null
  if (photo !== null) {
    const bytes = Buffer.from(JPG.exec(photo)?.[1] ?? '', 'base64')
    if (bytes.readUIntBE(0, 3) !== 0xffd8ff) throw new Error('Not a JPG.')
    // a new name each time, so a browser never shows the old photo from its cache
    path = `${user.id}/${crypto.randomUUID()}.jpg`
    const { error } = await files.upload(path, bytes, { contentType: 'image/jpeg' })
    if (error) throw error
  }
  const old = (await loadLedger())?.profile.photo_path
  await saveChanges([{ op: 'update', table: 'profiles', match: {}, set: { photo_path: path }, count: 1 }])
  // the change is saved by now, and a file that stays behind goes with the account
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
