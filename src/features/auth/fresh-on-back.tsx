'use client'

import { useEffect } from 'react'

/** After signing out, Back could show the page as the browser remembers it. Asking again sends the visitor to Sign in. */
export function FreshOnBack() {
  useEffect(() => {
    const onShow = (event: PageTransitionEvent) => event.persisted && location.reload()
    addEventListener('pageshow', onShow)
    return () => removeEventListener('pageshow', onShow)
  }, [])
  return null
}
