import { msg } from '@/domain/errors'
import type { AccountKind, Card } from '@/domain/types'

export const KIND_NAMES: Record<AccountKind, string> = {
  bank: msg('Bank account'),
  e_wallet: msg('E-wallet'),
  cash: msg('In hand'),
  credit_card: msg('Credit card'),
}
export const COLOUR_NAMES: Record<Card['colour'], string> = { black: msg('Black'), orange: msg('Orange'), grey: msg('Grey'), light: msg('Light') }
