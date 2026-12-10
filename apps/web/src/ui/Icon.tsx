import { ICONS, type IconName } from '@termbox/core/icons'

// Decorative: the button or text next to it carries the meaning.
export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === 'more' ? 3 : 2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {ICONS[name].map(d => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}
