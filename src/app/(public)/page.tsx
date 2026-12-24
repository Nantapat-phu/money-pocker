import { safeNext } from '@/features/auth/safe-next'
import { SignInPage } from '@/features/auth/sign-in-page'

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { next, problem } = await searchParams
  return <SignInPage next={safeNext(typeof next === 'string' ? next : null)} problem={typeof problem === 'string' ? problem : undefined} />
}
