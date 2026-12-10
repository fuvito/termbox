import type { ReactNode } from 'react'
import { useT } from './i18n'
import { buildHash } from './route'
import { Menu, type MenuItem, IconButton } from './ui'

// The page frame shared by every screen: brand and the three header actions, same as the extension.
export function Shell({
  children,
  menuItems,
}: {
  children: ReactNode
  menuItems: MenuItem[]
}) {
  const t = useT()
  return (
    <>
      <header className="tb-header">
        <div className="tb-header__inner">
          <a className="tb-header__brand" href={buildHash('search')}>
            TermBox<span className="tb-header__sub">on the web</span>
          </a>
          <IconButton icon="list" label={t('header.browseAZ')} tone="onBrand" onClick={() => { window.location.hash = buildHash('browse') }} />
          <IconButton icon="book" label={t('header.manageSources')} tone="onBrand" onClick={() => { window.location.hash = buildHash('glossaries') }} />
          <Menu label={t('header.more')} icon="more" tone="onBrand" items={menuItems} />
        </div>
      </header>
      <main className="tb-page">{children}</main>
    </>
  )
}
