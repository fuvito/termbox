import type { GlossarySource } from '@termbox/core/types'
import { useT } from '../i18n'
import { Button, Icon, Menu } from '../ui'

// Chooses which glossary a screen works on. When new terms can go to it there is one Add menu (Add term,
// Add many): two buttons did not fit beside the picker in a narrow column and wrapped onto separate lines.
export function GlossaryPicker({
  sources,
  value,
  onChange,
  onAddTerm,
  onAddMany,
}: {
  sources: GlossarySource[]
  value: string // a glossary id, or 'all'
  onChange: (id: string) => void
  onAddTerm?: () => void
  onAddMany?: () => void // table entry for many terms
}) {
  const t = useT()
  return (
    <div className="tb-row tb-row--spread">
      <label className="tb-picker">
        <Icon name="book" size={18} />
        <span className="tb-sr">{t('header.manageSources')}</span>
        <select value={value} onChange={e => onChange(e.target.value)}>
          {sources.length > 1 && <option value="all">{t('search.allSources')}</option>}
          {sources.map(s => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <span className="tb-picker__chevron">
          <Icon name="chevronDown" size={16} />
        </span>
      </label>
      {onAddTerm && onAddMany ? (
        <Menu
          label={t('browse.add')}
          text={t('browse.add')}
          icon="plus"
          items={[
            { label: t('sources.addTerm.title'), icon: 'plus', onSelect: onAddTerm },
            { label: t('bulk.button'), onSelect: onAddMany },
          ]}
        />
      ) : onAddTerm && (
        <span className="tb-row">
          <Button variant="ghost" icon="plus" onClick={onAddTerm}>
            {t('sources.addTerm.title')}
          </Button>
          {onAddMany && <Button variant="ghost" onClick={onAddMany}>{t('bulk.button')}</Button>}
        </span>
      )}
    </div>
  )
}
