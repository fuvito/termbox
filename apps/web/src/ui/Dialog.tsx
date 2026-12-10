import { type ReactNode, useEffect, useId, useRef } from 'react'

// The browser's own modal dialog: it traps focus, closes on Esc and gives focus back to the
// button that opened it. Clicking the dimmed area closes it too. `onClose` is called only when the
// person closes it (Esc, dimmed area, a button), not when the parent sets `open` to false.
export function Dialog({
  open,
  onClose,
  title,
  children,
  actions,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  actions?: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const closedByCode = useRef(false) // closing because `open` became false is not the person closing it

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) {
      closedByCode.current = true
      d.close()
    }
  }, [open])

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: Esc already closes the dialog natively; the click only handles the dimmed area
    <dialog
      ref={ref}
      className="tb-dialog"
      aria-labelledby={titleId}
      onClose={() => {
        if (closedByCode.current) closedByCode.current = false
        else onClose()
      }}
      onClick={e => {
        if (e.target === ref.current) onClose()
      }}
    >
      <div className="tb-dialog__body">
        <h2 id={titleId} className="tb-dialog__title">
          {title}
        </h2>
        <div>{children}</div>
        {actions && <div className="tb-dialog__actions">{actions}</div>}
      </div>
    </dialog>
  )
}
