'use client'

import { useI18n } from '@/i18n/provider'
import { Dialog } from '@/ui/controls/dialog'
import { FormError } from '@/ui/controls/field'
import { useSave } from '../site/use-save'

type Props = { command: 'removeSubscription' | 'removeInstallment' | 'removeBill'; plan: { id: number; name: string }; onClose: () => void; onRemoved?: () => void }

/** Asks before a plan is deleted. What was paid, and what friends owe, stays. */
export function RemovePlan({ command, plan, onClose, onRemoved }: Props) {
  const { t, tName } = useI18n()
  const { save, isSaving, problem } = useSave()
  return (
    <Dialog title={t('Remove {name}?', { name: tName(plan.name) })} onClose={onClose}>
      {(close) => (
        <>
          <p className="sub">
            {command === 'removeSubscription' ? t('It leaves the calendar. What you paid stays in your spending, and friends still owe what they owe.') : t('It leaves the calendar. What you paid stays in your spending.')}
          </p>
          <FormError>{problem()}</FormError>
          <div className="form-end">
            <button type="button" className="button" onClick={close} autoFocus>{t('Cancel')}</button>
            <button
              type="button"
              className="button is-danger"
              disabled={isSaving}
              onClick={async () => {
                if (!(await save(command, { id: plan.id }))) return
                close()
                onRemoved?.()
              }}
            >
              {t('Remove')}
            </button>
          </div>
        </>
      )}
    </Dialog>
  )
}
