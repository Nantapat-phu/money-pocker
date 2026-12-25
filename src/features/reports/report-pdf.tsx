import { Document, Font, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import type { Report } from '@/domain/reports/report'
import { sum } from '@/domain/money'
import type { Day, Satang } from '@/domain/types'
import { baht } from '@/i18n/format'
import type { DateFormats } from '@/i18n/format'
import type { Translate } from '@/i18n/translate'
import { GREEN, INK, LINE, MUTED, ORANGE, ORANGE_DARK } from './pdf-colors'

export type ReportWords = { t: Translate; tName: (name: string) => string; dates: DateFormats }
export type ReportFonts = { regular: string; semibold: string }

const css = StyleSheet.create({
  page: { padding: '40 44 52', fontFamily: 'Anuphan', fontSize: 9.5, lineHeight: 1.4, color: INK },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  bold: { fontWeight: 600 },
  sub: { color: MUTED },
  title: { marginTop: 20, fontSize: 24, fontWeight: 600, lineHeight: 1.25 },
  totals: { flexDirection: 'row', gap: 36, marginTop: 20, paddingTop: 14, borderTop: `2 solid ${INK}` },
  spent: { fontSize: 42, lineHeight: 1.2 },
  side: { width: 200 },
  sideLine: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, borderTop: `0.75 solid ${LINE}` },
  split: { flexDirection: 'row', gap: 2, height: 9, marginTop: 12 },
  legend: { flexDirection: 'row', gap: 18, marginTop: 6 },
  dot: { width: 7, height: 7, marginRight: 5, borderRadius: 2 },
  heading: { marginTop: 24, marginBottom: 6, fontSize: 13, fontWeight: 600 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 21, paddingVertical: 3, borderTop: `0.75 solid ${LINE}` },
  name: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  share: { width: 96, height: 5 },
  money: { width: 74, textAlign: 'right' },
  result: { width: 92, textAlign: 'right' },
  foot: { position: 'absolute', bottom: 24, left: 44, right: 44, fontSize: 8, color: MUTED },
})

const thai = new Intl.Segmenter('th', { granularity: 'word' })
/** Longer than any real word, and still less than the narrowest column with text a user typed. */
const LONGEST_WORD = /[^]{1,14}/gu

export function registerFonts({ regular, semibold }: ReportFonts) {
  Font.register({ family: 'Anuphan', fonts: [{ src: regular, fontWeight: 400 }, { src: semibold, fontWeight: 600 }] })
  // Thai has no spaces between words, so a line may end after any word, and inside one that has no end. Nothing gets a hyphen.
  Font.registerHyphenationCallback((text) => {
    const parts: { string: string; hyphen: null }[] = []
    for (const { segment, isWordLike } of thai.segment(text)) {
      // a comma stays with the word before it
      if (isWordLike || !parts.length) parts.push(...segment.match(LONGEST_WORD)!.map((string) => ({ string, hyphen: null })))
      else parts.at(-1)!.string += segment
    }
    return parts
  })
}

/** The font has Thai and Latin letters. An emoji is left out, and a letter it does not have is a question mark. */
export const printable = (name: string) =>
  name.replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}\u200d\ufe0f\u20e3]/gu, '').replace(/[^\p{Script=Thai}\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/gu, '?').trim() || '?'

const LINES = 20
/** How many categories fit on the page, when one more line tells the sum of the rest. A long name takes two lines. */
function fitting(names: string[]) {
  let left = LINES
  const last = names.findIndex((name) => (left -= name.replace(/\p{M}/gu, '').length > 20 ? 1.6 : 1) < 0)
  return last < 0 ? names.length : last
}

/** What Overview says of some days, on one page of paper. */
export function ReportPdf({ report, today, words: { t, tName, dates } }: { report: Report; today: Day; words: ReportWords }) {
  const { range, period, months, income, spent, want, need, goal, limit, categories } = report
  const days = t('{from} to {to}', { from: dates.longYear(range.start), to: dates.longYear(range.end) })
  const title = period ? dates.monthYear(period.month) : days
  const most = Math.max(1, ...categories.map((c) => c.spent))
  const room = (spent: Satang, limit: Satang) => (spent > limit ? t('{amount} over', { amount: baht(spent - limit) }) : t('{amount} left', { amount: baht(limit - spent) }))
  const names = categories.map(({ category }) => printable(tName(category.name)))
  const shown = fitting(names)
  const rest = categories.slice(shown)
  const side: [name: string, value: string, color?: string][] = [
    [t('Income'), baht(income), GREEN],
    [t('Left over'), baht(income - spent), income < spent ? ORANGE_DARK : undefined],
    ...(goal ? [[t('Saving goal'), baht(goal)] as [string, string]] : []),
    ...(limit ? [[t('Limit for all spending'), baht(limit)] as [string, string]] : []),
  ]
  return (
    <Document title={`Money Pocker, ${title}`} creator="Money Pocker" producer="Money Pocker">
      <Page size="A4" style={css.page}>
        <View style={css.row}>
          <Text style={[css.bold, { color: ORANGE_DARK }]}>Money Pocker</Text>
          <Text style={css.sub}>{t('Made on {date}', { date: dates.longYear(today) })}</Text>
        </View>
        <Text style={css.title}>{title}</Text>
        {period && <Text style={css.sub}>{days}</Text>}

        <View style={css.totals}>
          <View style={{ flex: 1 }}>
            <Text style={css.sub}>{t('Spending')}</Text>
            <Text style={css.spent}>{baht(spent)}</Text>
            <View style={css.split}>
              {[[want, ORANGE], [need, INK]].map(([amount, color]) => amount ? <View key={color} style={{ flex: Number(amount), backgroundColor: String(color), borderRadius: 2 }} /> : null)}
            </View>
            <View style={css.legend}>
              <Legend color={ORANGE} text={t('Wants {amount}', { amount: baht(want) })} />
              <Legend color={INK} text={t('Needs {amount}', { amount: baht(need) })} />
            </View>
          </View>
          <View style={css.side}>
            {side.map(([name, value, color], i) => (
              <View key={name} style={[css.sideLine, i ? {} : { borderTop: 0 }]}>
                <Text style={[css.sub, { flex: 1 }]}>{name}</Text>
                <Text style={[css.bold, color ? { color } : {}]}>{value}</Text>
              </View>
            ))}
          </View>
        </View>

        <Text style={css.heading}>{t('Spending by category')}</Text>
        <View style={[css.line, css.sub, { borderTop: 0, minHeight: 16 }]}>
          <Text style={css.name}>{t('Category')}</Text>
          <View style={css.share} />
          <Text style={css.money}>{t('Spent')}</Text>
          <Text style={css.money}>{t('Limit')}</Text>
          <Text style={css.result}>{' '}</Text>
        </View>
        {categories.slice(0, shown).map(({ category, spent, limit, state }, i) => {
          const color = category.necessity === 'want' ? ORANGE : INK
          return (
            <View key={category.id} style={css.line} wrap={false}>
              <View style={css.name}>
                <View style={[css.dot, { backgroundColor: color }]} />
                <Text style={{ flex: 1 }}>{names[i]}</Text>
              </View>
              <View style={css.share}><View style={{ width: `${(spent / most) * 100}%`, height: 5, borderRadius: 2, backgroundColor: color }} /></View>
              <Text style={[css.money, css.bold]}>{baht(spent)}</Text>
              <Text style={[css.money, css.sub]}>{limit === null ? '' : baht(limit)}</Text>
              <Text style={[css.result, state === 'over' ? { color: ORANGE_DARK, fontWeight: 600 } : css.sub]}>{limit === null ? t('No limit') : room(spent, limit)}</Text>
            </View>
          )
        })}
        {rest.length > 0 && (
          <View style={[css.line, css.sub]}>
            <Text style={{ flex: 1 }}>{rest.length === 1 ? t('1 more category') : t('{count} more categories', { count: rest.length })}</Text>
            <Text style={[css.money, { marginRight: css.money.width + css.result.width + 2 * css.line.gap }]}>{baht(sum(rest, (c) => c.spent))}</Text>
          </View>
        )}

        <View style={css.foot} fixed>
          <Text>{[months > 1 && t('The limits and the goal are for {count} months together.', { count: months }), t('Loans, transfers and balance adjustments are not part of these totals.')].filter(Boolean).join(' ')}</Text>
        </View>
      </Page>
    </Document>
  )
}

const Legend = ({ color, text }: { color: string; text: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
    <View style={[css.dot, { backgroundColor: color }]} />
    <Text>{text}</Text>
  </View>
)
