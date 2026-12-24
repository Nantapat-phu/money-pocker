import { isSection } from '../site/sections'

/** Where to go after signing in. Anything that is not a page of this site becomes Overview. */
export function safeNext(next: string | null | undefined): string {
  const section = /^\/([a-z]+)$/.exec(next ?? '')?.[1]
  return section && isSection(section) ? `/${section}` : '/overview'
}
