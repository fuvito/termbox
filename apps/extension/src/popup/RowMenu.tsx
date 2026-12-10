import { useEffect, useRef, useState } from 'react'
import { Icon, type Theme } from './shared'

export type RowAction = { label: string; onSelect: () => void; danger?: boolean; hidden?: boolean }

// The "Actions" menu on a glossary row: one button instead of a row of unlabeled icons.
// Items have words, Delete is last and red, arrow keys move, Escape closes and returns focus.
export function RowMenu({ label, actions, theme, fs, disabled, button }: {
  label: string; actions: RowAction[]; theme: Theme; fs: number; disabled?: boolean; button: React.CSSProperties
}) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const items = actions.filter(a => !a.hidden)

  useEffect(() => {
    if (!open) return
    box.current?.querySelector<HTMLElement>('[role=menuitem]')?.focus()
    const onAway = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', onAway)
    return () => document.removeEventListener('mousedown', onAway)
  }, [open])

  function onKeyDown(e: React.KeyboardEvent) {
    if (!open) return
    if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); opener.current?.focus(); return }
    const list = [...(box.current?.querySelectorAll<HTMLElement>('[role=menuitem]') ?? [])]
    const at = list.indexOf(document.activeElement as HTMLElement)
    const go = (i: number) => { e.preventDefault(); list[(i + list.length) % list.length]?.focus() }
    if (e.key === 'ArrowDown') go(at + 1)
    else if (e.key === 'ArrowUp') go(at - 1)
    else if (e.key === 'Home') go(0)
    else if (e.key === 'End') go(list.length - 1)
    else if (e.key === 'Tab') setOpen(false)
  }

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the key handler belongs to the menu and button inside
    <div ref={box} style={{ position: 'relative' }} onKeyDown={onKeyDown}>
      <button ref={opener} type="button" title={label} aria-label={label} aria-haspopup="menu" aria-expanded={open}
        disabled={disabled} onClick={() => setOpen(o => !o)} style={{ ...button, opacity: disabled ? 0.4 : 1 }}>
        <Icon name="more" size={18} width={2.6} />
      </button>
      {open && (
        <div role="menu" aria-label={label} style={{
          position: 'absolute', top: '100%', right: 0, zIndex: 20, minWidth: 150, padding: '4px 0', background: theme.surface,
          border: `1px solid ${theme.border}`, borderRadius: 8, boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
        }}>
          {items.map((a, i) => (
            <button key={a.label} type="button" role="menuitem"
              onClick={() => { setOpen(false); opener.current?.focus(); a.onSelect() }}
              style={{
                display: 'block', width: '100%', padding: '8px 12px', background: 'none', border: 'none', cursor: 'pointer',
                textAlign: 'left', fontSize: fs - 1, fontFamily: 'inherit', color: a.danger ? theme.error : theme.text,
                borderTop: a.danger && i > 0 ? `1px solid ${theme.border}` : 'none',
              }}>
              {a.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
