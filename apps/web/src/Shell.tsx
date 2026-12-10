import type { ReactNode } from 'react'
import { useT } from './i18n'
import { buildHash } from './route'
import { IconButton, Menu, type MenuItem } from './ui'
import { useOnline } from './useOnline'

// The page frame shared by every screen: brand and the three header actions, same as the extension.
export function Shell({
  children,
  menuItems,
  onUpdate,
}: {
  children: ReactNode
  menuItems: MenuItem[]
  onUpdate?: (() => void) | null
}) {
  const t = useT()
  const online = useOnline()
  return (
    <>
      <header className="tb-header">
        {/* a real link would change the page address (it is a hash), so it moves focus instead */}
        <a
          className="tb-skip"
          href={buildHash('search')}
          onClick={e => {
            e.preventDefault()
            document.getElementById('tb-main')?.focus()
          }}
        >
          {t('shell.skip')}
        </a>
        <div className="tb-header__inner">
          <a className="tb-header__brand" href={buildHash('search')}>
            <svg className="tb-header__logo" width="32" height="32" viewBox="0 0 64 64" aria-hidden="true">
              <rect width="64" height="64" rx="14" fill="rgb(255 255 255 / 18%)" />
              <rect x="12" y="12" width="40" height="40" fill="none" stroke="#fff" strokeWidth="3" />
              <rect x="17.5" y="21" width="29" height="7" fill="#fff" />
              <rect x="28" y="28" width="8" height="18" fill="#fff" />
            </svg>
            <span>
              TermBox<span className="tb-header__sub">on the web</span>
            </span>
          </a>
          <IconButton icon="list" label={t('header.browseAZ')} text={t('browse.title')} tone="onBrand" onClick={() => { window.location.hash = buildHash('browse') }} />
          <IconButton icon="book" label={t('nav.glossaries')} text={t('nav.glossaries')} tone="onBrand" onClick={() => { window.location.hash = buildHash('glossaries') }} />
          <Menu label={t('header.more')} icon="more" tone="onBrand" items={menuItems} />
        </div>
      </header>
      {!online && (
        <div className="tb-offlinebar" role="status">
          {t('offline.notice')}
        </div>
      )}
      {onUpdate && (
        <div className="tb-updatebar" role="status">
          <span>{t('app.updateReady')}</span>
          <button type="button" className="tb-btn tb-btn--primary" onClick={onUpdate}>
            {t('app.reload')}
          </button>
        </div>
      )}
      <main className="tb-page" id="tb-main" tabIndex={-1}>{children}</main>
    </>
  )
}
