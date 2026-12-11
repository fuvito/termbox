import type { IconName } from '@termbox/core/icons'
import { type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { IconButton } from './Button'
import { Icon } from './Icon'

export interface MenuItem {
  label: string
  icon?: IconName
  onSelect: () => void
  danger?: boolean
  disabled?: boolean
}

// A button that opens a short list of actions. Arrow keys move, Enter picks, Esc closes and
// focus goes back to the button; clicking elsewhere closes it too.
export function Menu({
  label,
  icon = 'more',
  items,
  tone = 'plain',
  header,
  text,
}: {
  label: string
  icon?: IconName
  items: MenuItem[]
  tone?: 'plain' | 'onBrand'
  header?: ReactNode
  text?: string // shown beside the icon on wide screens
}) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const listId = useId()

  useEffect(() => {
    if (!open) return
    root.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus()
    const onDown = (e: MouseEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  function close(refocus: boolean) {
    setOpen(false)
    if (refocus) root.current?.querySelector<HTMLElement>('button')?.focus()
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault()
      close(true)
      return
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Home' && e.key !== 'End') return
    const els = [...(root.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])]
    if (els.length === 0) return
    e.preventDefault()
    const i = els.indexOf(document.activeElement as HTMLElement)
    const next =
      e.key === 'Home' ? 0 : e.key === 'End' ? els.length - 1 : (i + (e.key === 'ArrowDown' ? 1 : -1) + els.length) % els.length
    els[next]?.focus()
  }

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: arrow keys inside the open menu bubble up to this wrapper
    <div className="tb-menu" ref={root} onKeyDown={onKeyDown}>
      <IconButton
        icon={icon}
        label={label}
        text={text}
        tone={tone}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => setOpen(o => !o)}
      />
      {open && (
        <div className="tb-menu__list" role="menu" id={listId} aria-label={label}>
          {header}
          {items.map(it => (
            <button
              key={it.label}
              type="button"
              role="menuitem"
              className={`tb-menu__item${it.danger ? ' tb-menu__item--danger' : ''}`}
              disabled={it.disabled}
              onClick={() => {
                close(true)
                it.onSelect()
              }}
            >
              {it.icon && <Icon name={it.icon} size={18} />}
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
