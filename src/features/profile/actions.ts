'use server'

import { redirect } from 'next/navigation'
import { removeAllPhotos, replacePhoto } from '@/lib/photos'
import { adminClient } from '@/lib/supabase/admin'
import { userClient } from '@/lib/supabase/server'
import { ownerOfPage } from '@/lib/user-ledger'

export async function changePhoto(owner: string, photo: string | null): Promise<string | null> {
  return replacePhoto(await ownerOfPage(owner), photo)
}

/**
 * Everything goes: the photos, then the user, and every row of theirs with them.
 * When the second step fails the photo is lost, which is better than a photo that is left without an owner.
 */
export async function deleteAccount(owner: string) {
  const user = await ownerOfPage(owner)
  const admin = adminClient()
  await removeAllPhotos(admin, user)
  const { error } = await admin.auth.admin.deleteUser(user.id)
  if (error) throw error
  await (await userClient()).auth.signOut({ scope: 'local' })
  redirect('/')
}
