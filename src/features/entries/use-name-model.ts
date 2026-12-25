import { useEffect, useState } from 'react'
import type { NameModel } from '@/domain/reading/guess-category'
import { sureness } from '@/domain/reading/name-model'

/** The starter model. It comes in after the page, and until then only past names and the word list count. */
export function useNameModel(): NameModel | undefined {
  const [model, setModel] = useState<NameModel>()
  useEffect(() => {
    let isWanted = true
    import('@/domain/reading/name-model.json').then(({ default: file }) => isWanted && setModel(() => (name: string) => sureness(file, name)), () => {})
    return () => void (isWanted = false)
  }, [])
  return model
}
