import type { IconName } from '@termbox/core/icons'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Icon } from './Icon'

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost'

export function Button({
  variant = 'secondary',
  icon,
  children,
  className = '',
  type = 'button',
  ...rest
}: {
  variant?: Variant
  icon?: IconName
  children: ReactNode
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={`tb-btn tb-btn--${variant} ${className}`.trim()} {...rest}>
      {icon && <Icon name={icon} size={18} />}
      {children}
    </button>
  )
}

// Icon-only buttons must say what they do: the label is the accessible name and the tooltip.
export function IconButton({
  icon,
  label,
  tone = 'plain',
  text,
  className = '',
  type = 'button',
  ...rest
}: {
  icon: IconName
  label: string
  tone?: 'plain' | 'onBrand'
  // Shown beside the icon on wide screens (the icon alone on phones). It should be part of the label.
  text?: string
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'>) {
  return (
    <button
      type={type}
      aria-label={label}
      data-tip={label}
      className={`tb-iconbtn tb-iconbtn--${tone}${text ? ' tb-iconbtn--text' : ''} ${className}`.trim()}
      {...rest}
    >
      <Icon name={icon} />
      {text && <span className="tb-iconbtn__text">{text}</span>}
    </button>
  )
}
