import { describe, expect, test } from 'vitest'
import { feedbackNote, feedbackRow, type Feedback } from '@/features/feedback/feedback'
import { limitPerSender } from '@/features/feedback/limit-per-sender'

const sent = (changes: object = {}) => feedbackRow({ kind: 'idea', message: 'A dark theme', section: 'transactions', screen: '1440x900', ...changes }, 'Firefox')
const refusalOf = (changes: object) => {
  try {
    sent(changes)
  } catch (error) {
    return (error as Error).message
  }
}

describe('FBK-02 a message has 1 to 1,000 characters', () => {
  test.each(['', '   ', undefined])('%j is empty', (message) => expect(refusalOf({ message })).toBe('Write a few words first.'))
  test('a face counts as one, as it does in the database', () => expect(sent({ message: '😀'.repeat(1000) }).message).toHaveLength(2000))
  test('1,001 letters are too many', () => expect(refusalOf({ message: 'a'.repeat(1001) })).toBe('Use up to {max} characters.'))
})

test('FBK-04 only the listed details are sent', () => {
  const extra = { search: 'coffee', url: '/transactions?q=coffee', user_id: 'somebody else', status: 'fixed' } satisfies object
  expect(sent(extra)).toEqual({ kind: 'idea', message: 'A dark theme', page: 'Transactions', screen_size: '1440x900', browser: 'Firefox' })
})
test('FBK-04 what the browser claims is not taken on trust', () => {
  expect(refusalOf({ kind: 'praise' })).toBe('Choose one.')
  expect(refusalOf({ section: 'coffee' })).toBe('Choose one.')
  expect(sent({ screen: 'coffee' }).screen_size).toBeNull()
  expect(feedbackRow({ kind: 'idea', message: 'x', section: 'goals', screen: '1x1' } satisfies Feedback, 'x'.repeat(400)).browser).toHaveLength(300)
})

test('FBK-10 the mail says when it came from the demo', () => {
  expect(feedbackNote(sent(), true)).toEqual({ ...feedbackNote(sent()), subject: 'Feedback from the demo: An idea, Transactions' })
})
test('FBK-09 the mail about it holds what was sent and nobody\'s name', () => {
  expect(feedbackNote(sent())).toEqual({ subject: 'Feedback: An idea, Transactions', text: 'A dark theme\n\nPage: Transactions\nScreen: 1440x900\nBrowser: Firefox' })
  expect(feedbackNote(feedbackRow({ kind: 'problem', message: '<b>x</b>', section: 'goals' }, '')).text).toBe('<b>x</b>\n\nPage: Goals\nScreen: not known\nBrowser: not known')
})

test('FBK-12 one visitor cannot use up the messages of the demo', () => {
  const start = Date.parse('2026-11-22T12:00:00+07:00')
  const mayI = limitPerSender(5)
  for (let i = 0; i < 5; i++) expect(mayI('203.0.113.7', start + i)).toBe(true)
  expect(mayI('203.0.113.7', start + 10)).toBe(false)
  expect(mayI('203.0.113.8', start + 10)).toBe(true)
  expect(mayI('203.0.113.7', start + 86_400_010)).toBe(true)
})
