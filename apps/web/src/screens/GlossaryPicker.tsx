import type { GlossarySource } from '@termbox/core/types'
import { useT } from '../i18n'
import { Button, Icon, Menu } from '../ui'

// Chooses which glossary a screen works on, with an Add term button when new terms can go to it.
export function GlossaryPicker({
  sources,
  value,
  onChange,
  onAddTerm,
  onAddMany,
  addAsMenu = false,
}: {
  sources: GlossarySource[]
  value: string // a glossary id, or 'all'
  onChange: (id: string) => void
  onAddTerm?: () => void
  onAddMany?: () => void // table entry for many terms
  addAsMenu?: boolean // one "Add" menu instead of two buttons (a narrow, fixed bar)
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
      {onAddTerm && addAsMenu && onAddMany ? (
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
