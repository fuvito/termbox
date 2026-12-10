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
  hint,
}: {
  value: string
  onChange: (v: string) => void
  label: string
  placeholder?: string
  clearLabel?: string
  inputRef?: Ref<HTMLInputElement>
  onKeyDown?: KeyboardEventHandler<HTMLInputElement>
  hint?: string // a key to show at the right when the box is empty, such as "/"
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
      {value === '' && hint && (
        <span className="tb-search__hint" aria-hidden="true">
          {hint}
        </span>
      )}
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

// A labelled text field with an optional hint. The label is always visible: placeholders disappear
// while typing and are not a label.
export function TextField({
  label,
  value,
  onChange,
  placeholder,
  hint,
  type = 'text',
  inputMode,
  disabled,
  multiline,
  required,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  hint?: string
  type?: 'text' | 'url' | 'password'
  inputMode?: 'url' | 'text'
  disabled?: boolean
  multiline?: boolean
  required?: boolean
}) {
  const id = useId()
  const hintId = `${id}-hint`
  return (
    <div className="tb-field">
      <label htmlFor={id} className="tb-field__label">
        {label}
      </label>
      {multiline ? (
        <textarea
          id={id}
          className="tb-field__input tb-field__textarea"
          rows={4}
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          aria-describedby={hint ? hintId : undefined}
          onChange={e => onChange(e.target.value)}
        />
      ) : (
        <input
          id={id}
          type={type}
          inputMode={inputMode}
          className="tb-field__input"
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          aria-describedby={hint ? hintId : undefined}
          onChange={e => onChange(e.target.value)}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
        />
      )}
      {hint && (
        <p id={hintId} className="tb-small tb-muted">
          {hint}
        </p>
      )}
    </div>
  )
}
