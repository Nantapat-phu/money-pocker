import { msg } from '../errors'
import type { Category } from '../types'

type Starter = Pick<Category, 'name' | 'emoji' | 'kind' | 'necessity'> & { description: string }
const need = (name: string, emoji: string, description: string): Starter => ({ name, emoji, description, kind: 'expense', necessity: 'need' })
const want = (name: string, emoji: string, description: string): Starter => ({ name, emoji, description, kind: 'expense', necessity: 'want' })
const income = (name: string, emoji: string, description: string): Starter => ({ name, emoji, description, kind: 'income', necessity: null })

/** The same list as private.handle_new_user() in the database. The demo uses this copy, and a test compares the two. */
export const STARTER_CATEGORIES: Starter[] = [
  need(msg('Food'), '🍜', msg('Everyday meals and groceries.')),
  need(msg('Rent'), '🏠', msg('Your room, paid on day 1 each month.')),
  need(msg('Utilities'), '💡', msg('Power and water bills.')),
  need(msg('Transport'), '🛵', msg('BTS, bus and motorbike taxi.')),
  need(msg('Phone'), '📱', msg('Your monthly phone bill.')),
  need(msg('Personal care'), '🧴', msg('Haircuts, skincare, soap and shampoo.')),
  need(msg('Installments'), '💳', msg('Things you pay for month by month.')),
  need(msg('Health'), '💊', msg('Medicine, doctor, dentist and gym.')),
  need(msg('Education'), '📚', msg('Tuition, textbooks, printing and exams.')),
  need(msg('Home'), '🧺', msg('Laundry, cleaning and things for your room.')),
  need(msg('Pets'), '🐱', msg('Food, litter and the vet.')),
  need(msg('Family and giving'), '🙏', msg('Money for family, merit, donations and gifts.')),
  want(msg('Shopping'), '🛍️', msg('Clothes, shoes, gadgets, toys. Things that can wait.')),
  want(msg('Entertainment'), '🎬', msg('Cinema, concerts and meals out with friends.')),
  want(msg('Drinks'), '🧋', msg('Coffee, tea, bubble tea and bottled drinks.')),
  want(msg('Subscriptions'), '📺', msg('Music, video and cloud plans. Only your share counts.')),
  want(msg('Travel'), '✈️', msg('Flights, hotels and trips away.')),
  income(msg('Allowance'), '👛', msg('Money from home each month.')),
  income(msg('Wages'), '💼', msg('Pay from work, part-time or full-time.')),
  income(msg('Gift'), '🎁', msg('Money people give you. You do not pay it back.')),
  income(msg('Other'), '🪙', msg('Money in that fits nowhere else, like a refund.')),
]
