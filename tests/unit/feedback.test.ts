import { describe, expect, test } from 'vitest'
import { feedbackNote, feedbackRow, type Feedback } from '@/features/feedback/feedback'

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

test('FBK-09 the mail about it holds what was sent and nobody\'s name', () => {
  expect(feedbackNote(sent())).toEqual({ subject: 'Feedback: An idea, Transactions', text: 'A dark theme\n\nPage: Transactions\nScreen: 1440x900\nBrowser: Firefox' })
  expect(feedbackNote(feedbackRow({ kind: 'problem', message: '<b>x</b>', section: 'goals' }, '')).text).toBe('<b>x</b>\n\nPage: Goals\nScreen: not known\nBrowser: not known')
})
