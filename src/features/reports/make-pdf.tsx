import { pdf } from '@react-pdf/renderer'
import type { Report } from '@/domain/reports/report'
import type { Statement } from '@/domain/reports/statement'
import type { Day } from '@/domain/types'
import { registerFonts, ReportPdf, type ReportWords } from './report-pdf'
import { StatementPdf, type StatementWords } from './statement-pdf'

registerFonts({ regular: new URL('./fonts/anuphan-regular.ttf', import.meta.url).href, semibold: new URL('./fonts/anuphan-semibold.ttf', import.meta.url).href })

export const makePdf = (report: Report, today: Day, words: ReportWords): Promise<Blob> => pdf(<ReportPdf report={report} today={today} words={words} />).toBlob()
export const makeStatement = (statement: Statement, accounts: Map<number, string>, title: string, today: Day, words: StatementWords): Promise<Blob> =>
  pdf(<StatementPdf {...{ statement, accounts, title, today, words }} />).toBlob()
