import type { Transaction } from '@/domain/types'
import type { Translate } from '@/i18n/translate'

export function kindName(t: Translate, kind: Transaction['kind']) {
  switch (kind) {
    case 'income': return t('Income')
    case 'expense': return t('Spending')
    case 'transfer': return t('Transfer')
    case 'adjustment': return t('Balance adjustment')
    case 'loan_out': return t('Loan, money out')
    case 'loan_in': return t('Loan, money in')
  } // prettier-ignore
}
