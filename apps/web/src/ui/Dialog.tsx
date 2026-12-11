import { type ReactNode, useEffect, useId, useRef } from 'react'

// Safari does not focus a button when it is clicked, so the browser has nothing to give focus back to
// when a dialog closes and a screen reader person is dropped at the top of the page. The last
// button or link that was clicked is remembered so the dialog can return focus to it itself.
let lastClicked: HTMLElement | null = null
if (typeof document !== 'undefined') {
  document.addEventListener(
    'click',
    e => {
      lastClicked = e.target instanceof Element ? e.target.closest<HTMLElement>('button, a[href], [role=button], summary') : null
    },
    true,
  )
}

// The browser's own modal dialog: it traps focus, closes on Esc and gives focus back to the
// button that opened it. Clicking the dimmed area closes it too. `onClose` is called only when the
// person closes it (Esc, dimmed area, a button), not when the parent sets `open` to false.
export function Dialog({
  open,
  onClose,
  title,
  children,
  actions,
  wide,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  actions?: ReactNode
  wide?: boolean // for a table: nearly the whole window
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const closedByCode = useRef(false) // closing because `open` became false is not the person closing it
  const opener = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      const active = document.activeElement
      // a focused control is the opener (keyboard); otherwise the one just clicked (Safari)
      const isControl = active instanceof HTMLElement && active.matches('button, a[href], input, select, textarea, summary, [role=button], [tabindex]:not([tabindex="-1"])')
      opener.current = isControl ? (active as HTMLElement) : lastClicked
      d.showModal()
    }
    if (!open && d.open) {
      closedByCode.current = true
      d.close()
    }
  }, [open])

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: Esc already closes the dialog natively; the click only handles the dimmed area
    <dialog
      ref={ref}
      className={wide ? "tb-dialog tb-dialog--wide" : "tb-dialog"}
      aria-labelledby={titleId}
      onClose={() => {
        // after the browser's own focus handling, which in Safari leaves focus on the page body (or
        // briefly on a button inside the dialog that has just been hidden)
        const back = opener.current
        const restore = () => {
          const active = document.activeElement
          // focus on the page itself (the main area takes it when a button is clicked in Safari) counts as lost
          const lost = !active || active === document.body || active.id === 'tb-main' || ref.current?.contains(active)
          if (lost && back?.isConnected) back.focus()
        }
        setTimeout(restore, 0)
        requestAnimationFrame(() => requestAnimationFrame(restore))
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
