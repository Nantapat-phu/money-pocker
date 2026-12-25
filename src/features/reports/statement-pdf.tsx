import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import { firstOfMonth } from '@/domain/dates'
import type { Statement, StatementGroup, StatementRow } from '@/domain/reports/statement'
import type { Day, Satang, Transaction } from '@/domain/types'
import { bahtExact, countOf } from '@/i18n/format'
import { kindName } from './kind-name'
import { GREEN, INK, LINE, MUTED, ORANGE_DARK } from './pdf-colors'
import { printable, type ReportWords } from './report-pdf'

export type StatementWords = ReportWords & { entryName: (entry: Transaction) => string }

const css = StyleSheet.create({
  page: { padding: '40 44 56', fontFamily: 'Anuphan', fontSize: 9, lineHeight: 1.4, color: INK },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  bold: { fontWeight: 600 },
  sub: { color: MUTED },
  title: { marginTop: 20, fontSize: 24, fontWeight: 600, lineHeight: 1.25 },
  totals: { flexDirection: 'row', alignItems: 'flex-end', gap: 28, marginTop: 18, marginBottom: 20, paddingTop: 12, borderTop: `2 solid ${INK}` },
  closing: { fontSize: 32, lineHeight: 1.2 },
  figure: { fontSize: 12, fontWeight: 600 },
  groups: { marginBottom: 22 },
  pair: { flexDirection: 'row', gap: 28 },
  group: { flex: 1, flexDirection: 'row', gap: 8, paddingVertical: 3, borderTop: `0.75 solid ${LINE}` },
  head: { flexDirection: 'row', gap: 10, paddingBottom: 5, color: MUTED, borderBottom: `1 solid ${INK}` },
  month: { marginTop: 12, marginBottom: 2, fontSize: 12, fontWeight: 600 },
  line: { flexDirection: 'row', gap: 10, paddingVertical: 4.5 },
  date: { width: 46 },
  what: { flex: 1 },
  note: { fontSize: 8, color: MUTED },
  account: { width: 78 },
  money: { width: 66, textAlign: 'right' },
  foot: { position: 'absolute', bottom: 24, left: 44, right: 100, fontSize: 8, color: MUTED },
  // from the top: a text with render and a line height does not show when it is placed from the bottom
  number: { position: 'absolute', top: 807, right: 44, width: 50, textAlign: 'right', fontSize: 8, color: MUTED },
})

const number = (amount: Satang) => bahtExact(amount).replace('฿', '')

/** The entries of some days one by one, on as many pages as it takes. */
export function StatementPdf({ statement, accounts, title, today, words }: { statement: Statement; accounts: Map<number, string>; title: string; today: Day; words: StatementWords }) {
  const { t, dates } = words
  const { range, rows, groups, hasBalance, opening, closing, moneyIn, moneyOut } = statement
  const days = t('{from} to {to}', { from: dates.longYear(range.start), to: dates.longYear(range.end) })
  const count = rows.length === 1 ? t('1 entry') : t('{count} entries', { count: countOf(rows.length) })
  const half = Math.ceil(groups.length / 2)
  const hasIn = hasBalance || moneyIn > 0
  const hasOut = hasBalance || moneyOut > 0
  const main = bahtExact(hasBalance ? closing : moneyOut || moneyIn)
  const figure = (name: string, amount: Satang, color: string = INK) => (
    <View><Text style={css.sub}>{name}</Text><Text style={[css.figure, { color }]}>{bahtExact(amount)}</Text></View>
  )
  const foot = (
    <>
      <Text style={css.foot} fixed>{t('Made from the entries in Money Pocker. This is not a document from a bank.')}</Text>
      <Text style={css.number} fixed render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
    </>
  )
  // the lines tell the day and the month, so the year needs a heading as soon as there are more months
  const hasMonths = rows.length > 0 && monthOf(rows[0]!) !== monthOf(rows.at(-1)!)
  const sheets = cut(rows)
  // so many categories fill the first page, and the heading of the table would stand there alone
  const isFull = groups.length > 40
  const table = (sheet: StatementRow[]) => (
    <>
      <View style={css.head} fixed>
        <Text style={css.date}>{t('Date')}</Text>
        <Text style={css.what}>{t('Entry')}</Text>
        <Text style={css.account}>{t('Account')}</Text>
        {hasIn && <Text style={css.money}>{t('Money in')}</Text>}
        {hasOut && <Text style={css.money}>{t('Money out')}</Text>}
        {hasBalance && <Text style={css.money}>{t('Balance')}</Text>}
      </View>
      {sheet.map((row, i) => {
        const before = sheet[i - 1]
        const month = hasMonths && (!before || monthOf(before) !== monthOf(row)) ? dates.monthYear(row.entry.happened_on) : null
        return <Line key={row.entry.id} row={row} month={month} hasEdge={before !== undefined && !month && before.entry.happened_on !== row.entry.happened_on} {...{ accounts, words, hasBalance, hasIn, hasOut }} />
      })}
    </>
  )
  return (
    <Document title={`Money Pocker, ${title}`} creator="Money Pocker" producer="Money Pocker">
      <Page size="A4" style={css.page}>
        {foot}
        <View style={css.row}>
          <Text style={[css.bold, { color: ORANGE_DARK }]}>Money Pocker</Text>
          <Text style={css.sub}>{t('Made on {date}', { date: dates.longYear(today) })}</Text>
        </View>
        <Text style={css.title}>{title}</Text>
        <Text style={css.sub}>{[title !== days && days, count].filter(Boolean).join(' · ')}</Text>

        <View style={css.totals}>
          <View style={{ flex: 1 }}>
            <Text style={css.sub}>{hasBalance ? t('Balance on {date}', { date: dates.longYear(range.end) }) : moneyOut ? t('Spent in these categories') : t('Money in')}</Text>
            <Text style={[css.closing, main.length > 12 ? { fontSize: 22 } : {}]}>{main}</Text>
          </View>
          {hasBalance && figure(t('Balance before'), opening)}
          {hasIn && hasOut && figure(t('Money in'), moneyIn, GREEN)}
          {hasBalance && figure(t('Money out'), moneyOut)}
        </View>

        <View style={css.groups}>
          {groups.slice(0, half).map((left, i) => (
            <View key={i} style={css.pair} wrap={false}>
              <Group group={left} words={words} />
              {groups[half + i] ? <Group group={groups[half + i]!} words={words} /> : <View style={{ flex: 1 }} />}
            </View>
          ))}
        </View>

        {sheets[0] && !isFull && table(sheets[0])}
      </Page>
      {sheets.slice(isFull ? 0 : 1).map((sheet) => <Page key={sheet[0]!.entry.id} size="A4" style={css.page}>{foot}{table(sheet)}</Page>)}
    </Document>
  )
}

/** Laying out a page takes longer the more comes after it, so years of entries are cut into parts, where a month ends if possible. */
function cut(rows: StatementRow[]) {
  const sheets: StatementRow[][] = []
  for (const row of rows) {
    const last = sheets.at(-1)
    if (!last || last.length >= 160 || (last.length >= 80 && monthOf(row) !== monthOf(last.at(-1)!))) sheets.push([row])
    else last.push(row)
  }
  return sheets
}
const monthOf = ({ entry }: StatementRow) => firstOfMonth(entry.happened_on)

function Group({ group: { category, kind, count, amount }, words: { t, tName } }: { group: StatementGroup; words: StatementWords }) {
  return (
    <View style={css.group}>
      <Text style={{ flex: 1 }}>{category ? printable(tName(category.name)) : kindName(t, kind)}</Text>
      <Text style={css.sub}>{count === 1 ? t('1 entry') : t('{count} entries', { count: countOf(count) })}</Text>
      <Text style={[css.bold, { width: 78, textAlign: 'right', color: amount > 0 ? GREEN : INK }]}>{`${amount > 0 ? '+' : ''}${number(Math.abs(amount))}`}</Text>
    </View>
  )
}

type LineProps = { row: StatementRow; accounts: Map<number, string>; words: StatementWords; /** Above the first line of a month. */ month: string | null; hasEdge: boolean; hasBalance: boolean; hasIn: boolean; hasOut: boolean }
function Line({ row: { entry, category, amount, balance }, accounts, words: { t, tName, dates, entryName }, month, hasEdge, hasBalance, hasIn, hasOut }: LineProps) {
  const from = accounts.get(entry.account_id) ?? ''
  const to = accounts.get(entry.to_account_id!)
  const name = printable(entryName(entry))
  const about = to ? bahtExact(entry.amount) : category && printable(tName(category.name))
  return (
    <View wrap={false}>
      {month && <Text style={css.month}>{month}</Text>}
      <View style={[css.line, hasEdge ? { borderTop: `0.75 solid ${LINE}` } : {}]}>
      <Text style={[css.date, css.sub]}>{dates.short(entry.happened_on)}</Text>
      <View style={css.what}>
        <Text>{name}{about && about !== name && <Text style={css.sub}>{`  ${about}`}</Text>}</Text>
        {entry.note && <Text style={css.note}>{printable(entry.note)}</Text>}
      </View>
      <Text style={[css.account, css.sub]}>{printable(to ? t('{from} to {to}', { from, to }) : from)}</Text>
      {hasIn && <Text style={[css.money, { color: GREEN }]}>{amount > 0 ? number(amount) : ''}</Text>}
      {hasOut && <Text style={css.money}>{amount < 0 ? number(-amount) : ''}</Text>}
      {hasBalance && <Text style={[css.money, css.bold, balance < 0 ? { color: ORANGE_DARK } : {}]}>{number(balance)}</Text>}
      </View>
    </View>
  )
}
