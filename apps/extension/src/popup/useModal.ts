import { useEffect, useRef } from 'react'

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'

function focusables(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    el => !(el as HTMLButtonElement).disabled && el.getClientRects().length > 0,
  )
}

// What every dialog needs to be usable without a mouse, in one place:
// - focus moves into the dialog when it opens (a field that asks for focus keeps it),
// - Tab and Shift+Tab stay inside while it is open,
// - Escape closes it, wherever the focus is (a key handler that wants Escape for itself, such as a
//   step back inside the dialog, calls preventDefault first),
// - focus goes back to the button that opened it when it closes (or to the element marked
//   data-modal-return when that button is gone).
// Put the returned ref on the element with role="dialog".
export function useModal<T extends HTMLElement>(onClose: () => void) {
  const ref = useRef<T>(null)
  const close = useRef(onClose)
  close.current = onClose
  // The opener is read while rendering, because a field with autoFocus takes focus before any
  // effect runs.
  const opener = useRef<HTMLElement | null | undefined>(undefined)
  if (opener.current === undefined) opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const from = opener.current
    if (!dialog.contains(document.activeElement)) (focusables(dialog)[0] ?? dialog).focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        e.preventDefault()
        close.current()
      } else if (e.key === 'Tab') {
        const items = focusables(dialog)
        if (items.length === 0) {
          e.preventDefault()
          return
        }
        const first = items[0] as HTMLElement
        const last = items[items.length - 1] as HTMLElement
        const active = document.activeElement
        if (!dialog.contains(active)) {
          e.preventDefault()
          first.focus()
        } else if (e.shiftKey && active === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && active === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      // the opener may be gone (a menu item closes with its menu): fall back to the marked button
      const back = from?.isConnected ? from : document.querySelector<HTMLElement>('[data-modal-return]')
      back?.focus()
    }
  }, [])

  return ref
}
