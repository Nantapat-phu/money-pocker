import { isSection } from '../site/sections'

/** Where to go after signing in. Anything that is not a page of this site becomes Overview. */
export function safeNext(next: string | null | undefined): string {
  const [, section, question = ''] = /^\/([a-z]+)(\?[a-z]+=[\w-]+)?$/.exec(next ?? '') ?? []
  return section && isSection(section) ? `/${section}${question}` : '/overview'
}
