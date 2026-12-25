import { read } from '@/domain/commands/read'
import { msg } from '@/domain/errors'
import { SECTIONS, type Section } from '../site/sections'

export const KINDS = [
  { value: 'problem', label: msg('A problem'), question: msg('What happened, and what did you expect?') },
  { value: 'hard_to_use', label: msg('Hard to use'), question: msg('What were you trying to do?') },
  { value: 'idea', label: msg('An idea'), question: msg('What would you like to have?') },
] as const
export type Kind = (typeof KINDS)[number]['value']
export const MESSAGE_LENGTH = 1000
/** `screen` is what fits in the window, such as 1440x900. */
export type Feedback = { kind: Kind; message: string; section: Section; screen: string }

/** What is kept. The page is named by us, so nothing that was searched for or typed in the address comes along. */
export function feedbackRow(input: object, browser: string) {
  const form = read(input)
  return {
    kind: form.oneOf('kind', KINDS.map((k) => k.value)),
    message: form.text('message', MESSAGE_LENGTH, msg('Write a few words first.')),
    page: SECTIONS[form.oneOf('section', Object.keys(SECTIONS) as Section[])].title,
    screen_size: /^\d{1,5}x\d{1,5}$/.exec(String((input as Partial<Feedback>).screen))?.[0] ?? null,
    browser: browser.slice(0, 300),
  }
}

/** Tells the person who runs the site. Plain text, so nothing that was typed can act as code, and nobody is named. */
export function feedbackNote({ kind, message, page, screen_size, browser }: ReturnType<typeof feedbackRow>, isDemo = false) {
  const { label } = KINDS.find((k) => k.value === kind)!
  return { subject: `Feedback${isDemo ? ' from the demo' : ''}: ${label}, ${page}`, text: [message, '', `Page: ${page}`, `Screen: ${screen_size ?? 'not known'}`, `Browser: ${browser || 'not known'}`].join('\n') }
}
