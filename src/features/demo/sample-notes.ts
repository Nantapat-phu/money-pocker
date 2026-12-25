// Invented notes for the demo. No real person or place.
import type { Transaction } from '@/domain/types'

/** What somebody might write about an entry with this name. */
const NOTES: Record<string, string[]> = {
  Groceries: [
    'Rice, eggs and vegetables for the week. The big bag of rice should last until the end of the month, so buy only fresh things next time',
    'Fruit was on sale',
    'Milk, bread and coffee',
  ],
  Dinner: ['Rice soup near the dorm', 'Too tired to cook', 'Ordered in, it was raining'],
  'Dinner with friends': ["Hot pot for Fah's birthday, five of us shared the bill"],
  'Cinema with friends': ['The late show, tickets were cheaper'],
  'Concert with friends': ['Paid early to get the cheaper seats'],
  Shoes: ['The old pair had a hole. These are for walking to class, not for sport'],
  Notebooks: ['Three for the new term'],
  'T-shirt': ['For the faculty sports day'],
  Haircut: ['Next one in about two months'],
  Pharmacy: ['Cold medicine and vitamin C'],
  'Motorbike taxi': ['Late for the morning class'],
  'Power and water': ['Split with my roommate, this is my half'],
  'English course': ['Counts towards the English test in May'],
  'Gift for grandma': ['A warm blanket, she liked the green one'],
  'Lent to Mint': ['Mint forgot the wallet at home'],
  'Borrowed from Ploy': ['For the statistics textbook'],
}
/** One in so many entries with the same name has a note, as when somebody writes one only now and then. */
const EVERY = 3

/** Adds the notes. Counted from the newest entry, so there are always some at the top of the list. */
export function addNotes(transactions: Transaction[]) {
  const seen = new Map<string, number>()
  for (const entry of transactions.toReversed()) {
    const notes = NOTES[entry.name]
    if (!notes) continue
    const nth = seen.get(entry.name) ?? 0
    seen.set(entry.name, nth + 1)
    if (nth % EVERY === 0) entry.note = notes[(nth / EVERY) % notes.length]!
  }
}
