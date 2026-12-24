'use client'

import { useEffect, useId, useState, type ReactNode } from 'react'
import './dialog.css'

type Props = { title: string; onClose: () => void; /** Gets a function that closes the window. */ children: (close: () => void) => ReactNode }

/** A window above the page. The browser keeps the focus inside, closes it on Escape and gives the focus back. */
export function Dialog({ title, onClose, children }: Props) {
  const [dialog, setDialog] = useState<HTMLDialogElement | null>(null)
  const id = useId()
  useEffect(() => {
    if (!dialog?.open) dialog?.showModal()
  }, [dialog])
  const close = () => dialog?.close()
  return (
    <dialog
      ref={setDialog}
      className="dialog"
      aria-labelledby={id}
      onClose={() => {
        onClose()
        // the button that opened it can be gone by now, such as after removing something
        if (document.activeElement === document.body) document.getElementById('content')?.focus({ preventScroll: true })
      }}
      onPointerDown={(e) => e.target === e.currentTarget && close()}
    >
      <div className="dialog-body">
        <h2 id={id}>{title}</h2>
        {children(close)}
      </div>
    </dialog>
  )
}
