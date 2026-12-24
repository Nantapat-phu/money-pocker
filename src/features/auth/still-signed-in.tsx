'use client'

import { useEffect } from 'react'

/** Pages open without asking the server, so a tab that is returned to asks if its visitor is still the one who is signed in. If not, loading again leads to Sign in, or to the pages of whoever is. */
export function StillSignedIn({ user }: { user: string }) {
  useEffect(() => {
    let isAsking = false
    const ask = async () => {
      if (document.hidden || isAsking) return
      isAsking = true
      // without a connection there is no answer, and then the page stays
      const answer = await fetch(`/api/signed-in?user=${user}`).catch(() => null)
      if (answer?.status === 401) location.reload()
      isAsking = false
    }
    // after signing out, Back could show the page as the browser remembers it
    const onShow = (event: PageTransitionEvent) => event.persisted && location.reload()
    addEventListener('pageshow', onShow)
    addEventListener('focus', ask)
    document.addEventListener('visibilitychange', ask)
    return () => {
      removeEventListener('pageshow', onShow)
      removeEventListener('focus', ask)
      document.removeEventListener('visibilitychange', ask)
    }
  }, [user])
  return null
}
