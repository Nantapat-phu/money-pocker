import { pdf } from '@react-pdf/renderer'
import type { Report } from '@/domain/report'
import type { Day } from '@/domain/types'
import { registerFonts, ReportPdf, type ReportWords } from './report-pdf'

registerFonts({ regular: new URL('./fonts/anuphan-regular.ttf', import.meta.url).href, semibold: new URL('./fonts/anuphan-semibold.ttf', import.meta.url).href })

export const makePdf = (report: Report, today: Day, words: ReportWords): Promise<Blob> => pdf(<ReportPdf report={report} today={today} words={words} />).toBlob()
