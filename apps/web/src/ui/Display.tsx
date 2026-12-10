import type { IconName } from '@termbox/core/icons'
import type { KeyboardEventHandler, ReactNode } from 'react'
import { Icon } from './Icon'

export function Tag({ children, tone = 'domain' }: { children: ReactNode; tone?: 'domain' | 'source' }) {
  return <span className={`tb-tag tb-tag--${tone}`}>{children}</span>
}

export function Card({
  children,
  className = '',
  onKeyDown,
}: {
  children: ReactNode
  className?: string
  onKeyDown?: KeyboardEventHandler<HTMLDivElement>
}) {
  // onKeyDown only catches keys pressed on the controls inside (a shortcut such as Escape), the card itself is not a control
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: see above
    <div className={`tb-card ${className}`.trim()} onKeyDown={onKeyDown}>
      {children}
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  children,
  action,
}: {
  icon: IconName
  title: string
  children?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="tb-empty">
      <span className="tb-empty__icon">
        <Icon name={icon} size={32} />
      </span>
      <h2 className="tb-empty__title">{title}</h2>
      {children && <p className="tb-empty__text">{children}</p>}
      {action}
    </div>
  )
}
