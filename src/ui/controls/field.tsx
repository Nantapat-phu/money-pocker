'use client'

import { useId, type ComponentProps, type ReactNode } from 'react'
import { cx } from '../cx'
import './field.css'

type Common = { label: string; error?: string; hint?: string }

/** A labelled box to type in. What is wrong with it is said right under it. */
export function Field({ label, error, hint, className, ...input }: Common & ComponentProps<'input'>) {
  const id = useId()
  const about = error || hint ? id : undefined
  return (
    <label className={cx('field', className)}>
      <span>{label}</span>
      <input className="field-box" autoComplete="off" aria-invalid={Boolean(error)} aria-describedby={about} {...input} />
      <FieldNote id={id} error={error} hint={hint} />
    </label>
  )
}
/** The same for a text of more than one line. */
export function AreaField({ label, error, hint, className, ...area }: Common & ComponentProps<'textarea'>) {
  const id = useId()
  const about = error || hint ? id : undefined
  return (
    <label className={cx('field', className)}>
      <span>{label}</span>
      <textarea className="field-box field-area" autoComplete="off" aria-invalid={Boolean(error)} aria-describedby={about} {...area} />
      <FieldNote id={id} error={error} hint={hint} />
    </label>
  )
}
/** The same for something that is not an input, such as a picker. Its child gets the id of the message. */
export function FieldGroup({ label, error, hint, className, children }: Common & { className?: string; children: (errorId?: string) => ReactNode }) {
  const id = useId()
  return (
    <div className={cx('field', className)}>
      <span aria-hidden>{label}</span>
      {children(error ? id : undefined)}
      <FieldNote id={id} error={error} hint={hint} />
    </div>
  )
}
const FieldNote = ({ id, error, hint }: { id: string; error?: string; hint?: string }) =>
  error || hint ? <small id={id} className={cx(error && 'is-wrong')}>{error || hint}</small> : null

/** What went wrong with a whole form. */
export const FormError = ({ children }: { children?: string }) => (children ? <p role="alert" className="form-error">{children}</p> : null)
