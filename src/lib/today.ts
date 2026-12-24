import 'server-only'
import { todayInThailand } from '@/domain/dates'

/** TEST_NOW lets the tests of the whole site run on their own day. */
export const serverToday = () => todayInThailand(process.env.TEST_NOW ? new Date(process.env.TEST_NOW) : new Date())
