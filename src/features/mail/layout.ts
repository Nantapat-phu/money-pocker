// One frame for every mail. Tables and styles on each part, because Gmail drops most other CSS.
import type { Language } from '@/i18n/translate'

/** Finished HTML. Whatever a user typed only gets in through `esc`. */
type Html = string
export type Mail = { subject: string; /** Shown next to the subject in the list of mails. */ preview: string; /** Why it was sent. */ foot: string; body: Html }
export type Row = { title: string; note: string; amount: string; isHot?: boolean }

const FONT = "Anuphan, Sarabun, Thonburi, 'Leelawadee UI', Tahoma, sans-serif"
const [INK, MUTED, LINE, PAGE, WHITE] = ['#1e1e17', '#5f5f5a', '#dcdcd7', '#f6f6f6', '#ffffff']
export const esc = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

// The editor of Gmail drops the short "background", so every fill is set twice: bgcolor and background-color.
const fill = (color: string) => `background-color:${color};`
const cell = (html: Html, style = '') => `<tr><td style="${style}">${html}</td></tr>`
const table = (rows: Html, style = '', attributes = '') => `<table role="presentation" cellpadding="0" cellspacing="0" border="0" ${attributes} style="border-collapse:separate;${style}">${rows}</table>`

export const heading = (text: string) => cell(`<h1 style="margin:0;font-size:26px;line-height:1.4;font-weight:600">${esc(text)}</h1>`, 'padding:0 32px 8px')
export const paragraph = (text: string) => cell(`<p style="margin:0;font-size:16px;line-height:1.65;color:${MUTED}">${esc(text)}</p>`, 'padding:0 32px 24px')

/** The report itself. It has an edge, so it is one piece also where fills are dropped. */
export const card = (...parts: Html[]) => cell(table(parts.join(''), `width:100%;border:1px solid #cfcfca;border-radius:18px;${fill(WHITE)}`, `width="100%" bgcolor="${WHITE}"`), 'padding:0 20px 24px')
export const total = (label: string, amount: string) =>
  cell(`<p style="margin:0;font-size:14px;line-height:1.5;color:${MUTED}">${esc(label)}</p><p style="margin:0;font-size:32px;line-height:1.3;font-weight:600">${esc(amount)}</p>`, 'padding:22px 20px 6px')

export function list(rows: Row[]): Html {
  if (!rows.length) return ''
  const line = ({ title, note, amount, isHot }: Row, i: number) => {
    const edge = i ? `border-top:1px solid ${LINE};` : ''
    return `<tr><td style="${edge}padding:14px 12px 14px 0;font-size:16px;line-height:1.5"><strong style="font-weight:600">${esc(title)}</strong><br><span style="font-size:14px;color:${MUTED}">${esc(note)}</span></td>
<td align="right" style="${edge}padding:14px 0;font-size:18px;font-weight:600;white-space:nowrap;color:${isHot ? '#c2461f' : INK}">${esc(amount)}</td></tr>`
  }
  return cell(table(rows.map(line).join(''), 'width:100%', 'width="100%"'), 'padding:6px 20px 10px')
}

export function buttons(...items: { label: string; href: string; isQuiet?: boolean }[]): Html {
  const button = ({ label, href, isQuiet }: (typeof items)[number]) => {
    const [back, ink] = isQuiet ? [WHITE, INK] : [INK, WHITE]
    return table(
      `<tr><td bgcolor="${back}" style="border-radius:999px;border:1px solid ${INK};${fill(back)}"><a href="${esc(href)}" style="display:inline-block;padding:12px 22px;border-radius:999px;font-size:16px;font-weight:600;text-decoration:none;color:${ink};${fill(back)}">${esc(label)}</a></td></tr>`,
      'display:inline-table;margin:0 4px 8px',
    )
  }
  return cell(items.map(button).join(''), 'padding:0 20px 24px;text-align:center')
}

/** Pocker says something. */
export const pocker = (site: string, line: string) =>
  cell(
    table(`<tr><td bgcolor="#fce9e1" style="padding:12px 20px;border-radius:18px;${fill('#fce9e1')}color:#a03714;font-size:16px;line-height:1.5;text-align:center">${esc(line)}</td></tr>`, 'margin:0 auto 12px', 'align="center"') +
      `<div style="clear:both"><img src="${site}/mail/pocker.png" height="160" alt="Pocker" style="display:block;margin:0 auto"></div>`,
    'padding:10px 20px 18px;text-align:center',
  )

type Around = { language: Language; site: string; /** What the link to the settings says. */ settings: string }

/** The same words without the looks, for readers that show no HTML. A mail with only HTML also looks more like spam. */
export const plain = ({ foot, body }: Mail, { site, settings }: Omit<Around, 'language'>) =>
  `${body}<p>${esc(foot)}</p><a href="${site}/settings">${esc(settings)}</a>`
    .replace(/<a href="([^"]*)"[^>]*>([^<]*)<\/a>/g, '$2: $1')
    .replace(/<[^>]+>/g, '\n')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/\s*\n\s*/g, '\n')
    .trim()

export function page({ preview, foot, body }: Mail, { language, site, settings }: Around): Html {
  const inside =
    cell(`<img src="${site}/mail/logo.png" height="44" alt="Money Pocker" style="display:block">`, 'padding:28px 32px 20px') +
    body +
    cell(`<p style="margin:0;border-top:1px solid ${LINE};padding-top:16px;font-size:13px;line-height:1.6;color:${MUTED}">${esc(foot)} <a href="${site}/settings" style="display:block;color:#b8421c">${esc(settings)}</a></p>`, 'padding:0 32px 28px')
  const sheet = table(inside, `width:100%;max-width:560px;${fill(WHITE)}border-radius:20px;text-align:left`, `width="560" bgcolor="${WHITE}"`)
  return `<!doctype html>
<html lang="${language}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Money Pocker</title></head>
<body style="margin:0;${fill(PAGE)}color:${INK};font-family:${FONT}">
<div style="display:none;max-height:0;overflow:hidden">${esc(preview)}</div>
${table(`<tr><td align="center" style="padding:24px 12px">${sheet}</td></tr>`, `width:100%;${fill(PAGE)}`, `width="100%" bgcolor="${PAGE}"`)}
</body></html>`
}
