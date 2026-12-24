import { isSection } from '../site/sections'

/** Where to go after signing in. Anything that is not a page of this site becomes Overview. */
export function safeNext(next: string | null | undefined): string {
  const [, section, rest = ''] = /^\/([a-z]+)([?#].*)?$/.exec(next ?? '') ?? []
  if (!section || !isSection(section)) return '/overview'
  return `/${section}${/^\?[a-z]+=[\w-]+(&[a-z]+=[\w-]+)*$/.test(rest) ? rest : ''}`
}
