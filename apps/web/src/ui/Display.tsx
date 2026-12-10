import type { ReactNode } from 'react'
import type { IconName } from '@termbox/core/icons'
import { Icon } from './Icon'

export function Tag({ children, tone = 'domain' }: { children: ReactNode; tone?: 'domain' | 'source' }) {
  return <span className={`tb-tag tb-tag--${tone}`}>{children}</span>
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`tb-card ${className}`.trim()}>{children}</div>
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
