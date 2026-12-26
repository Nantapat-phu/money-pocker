'use client'

import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { cx } from '../cx'
import './dialog.css'

type Props = { title: string; /** For pictures or tables. */ isWide?: boolean; /** Stays open, such as until an answer is there. */ isHeld?: boolean; /** Out of sight while another window has its place. What was typed is still there after it. */ isAway?: boolean; onClose: () => void; /** Gets a function that closes the window. */ children: (close: () => void) => ReactNode }

/** A window above the page. The browser keeps the focus inside, closes it on Escape and gives the focus back. */
export function Dialog({ title, isWide, isHeld, isAway, onClose, children }: Props) {
  const [dialog, setDialog] = useState<HTMLDialogElement | null>(null)
  const id = useId()
  // letting go outside after selecting text inside does not close it
  const startedOutside = useRef(false)
  useEffect(() => {
    if (isAway) dialog?.close()
    else if (!dialog?.open) dialog?.showModal()
  }, [dialog, isAway])
  // the button that opened it can be gone by now, such as after deleting something
  useEffect(() => () => {
    if (!document.activeElement || document.activeElement === document.body) document.getElementById('content')?.focus({ preventScroll: true })
  }, [])
  const close = () => {
    if (!isHeld) dialog?.close()
  }
  return (
    <dialog
      ref={setDialog}
      className={cx('dialog', isWide && 'is-wide')}
      aria-labelledby={id}
      // Escape: closedby for most browsers, onCancel for the ones that do not know it yet
      {...(isHeld && { closedby: 'none' })}
      onCancel={(e) => isHeld && e.target === e.currentTarget && e.preventDefault()}
      // React also tells this one when a window opened from inside it closes
      onClose={(e) => e.target === e.currentTarget && !isAway && onClose()}
      onPointerDown={(e) => void (startedOutside.current = e.target === e.currentTarget)}
      onClick={(e) => e.target === e.currentTarget && startedOutside.current && close()}
    >
      <div className="dialog-body">
        <h2 id={id}>{title}</h2>
        {children(close)}
      </div>
    </dialog>
  )
}
