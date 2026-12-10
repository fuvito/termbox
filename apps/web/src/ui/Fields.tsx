import { type KeyboardEventHandler, type Ref, useId } from 'react'
import { Icon } from './Icon'

export function SearchField({
  value,
  onChange,
  label,
  placeholder,
  clearLabel = 'Clear search',
  inputRef,
  onKeyDown,
}: {
  value: string
  onChange: (v: string) => void
  label: string
  placeholder?: string
  clearLabel?: string
  inputRef?: Ref<HTMLInputElement>
  onKeyDown?: KeyboardEventHandler<HTMLInputElement>
}) {
  return (
    <search className="tb-search">
      <span className="tb-search__icon">
        <Icon name="search" />
      </span>
      <input
        type="search"
        ref={inputRef}
        onKeyDown={onKeyDown}
        className="tb-search__input"
        value={value}
        onChange={e => onChange(e.target.value)}
        aria-label={label}
        placeholder={placeholder}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
      />
      {value !== '' && (
        <button type="button" className="tb-search__clear" aria-label={clearLabel} onClick={() => onChange('')}>
          <Icon name="x" size={18} />
        </button>
      )}
    </search>
  )
}

// A switch between two or three choices. Real radio buttons, so arrow keys work for free.
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string }[]
  label: string
}) {
  const name = useId()
  return (
    <fieldset className="tb-segmented">
      <legend className="tb-sr">{label}</legend>
      {options.map(o => (
        <label key={o.value} className="tb-segmented__option">
          <input
            type="radio"
            name={name}
            value={o.value}
            checked={value === o.value}
            onChange={() => onChange(o.value)}
          />
          <span>{o.label}</span>
        </label>
      ))}
    </fieldset>
  )
}
