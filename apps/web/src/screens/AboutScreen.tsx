import type { GlossarySource } from '@termbox/core/types'
import { useT } from '../i18n'
import type { LangPacks } from '../storage/store'
import { Card } from '../ui'

const LINKS = [
  { key: 'about.userGuide', url: 'https://github.com/fuvito/termbox/blob/main/USER-GUIDE.md' },
  { key: 'about.whatsNew', url: 'https://github.com/fuvito/termbox/blob/main/CHANGELOG.md' },
  { key: 'about.privacyPolicy', url: 'https://github.com/fuvito/termbox/blob/main/PRIVACY.md' },
  { key: 'about.termsConditions', url: 'https://github.com/fuvito/termbox/blob/main/TERMS.md' },
]

const MORE = [
  { key: 'about.extension', url: 'https://www.fuatyazar.com/termbox/extension' },
  { key: 'about.iphone', url: 'https://www.fuatyazar.com/termbox/iphone' },
  { key: 'about.developers', url: 'https://www.fuatyazar.com/termbox/developers' },
]

const external = { target: '_blank', rel: 'noopener noreferrer' } as const

// Version, licence, links and who made the glossaries and language packs in use.
export function AboutScreen({ sources, packs }: { sources: GlossarySource[]; packs: LangPacks }) {
  const t = useT()
  const credited = sources.filter(s => s.author)
  const packsWithAuthor = Object.entries(packs).filter(([, strings]) => strings._author)
  return (
    <div className="tb-stack tb-about">
      <Card>
        <div className="tb-stack tb-about__head">
          <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true" className="tb-about__logo">
            <rect width="64" height="64" rx="16" fill="#3B4BC8" />
            <rect x="7.5" y="7.5" width="49" height="49" fill="none" stroke="white" strokeWidth="3" />
            <rect x="14" y="18" width="34" height="8" fill="white" />
            <rect x="27" y="26" width="10" height="21" fill="white" />
          </svg>
          <h1 className="tb-h1">TermBox</h1>
          <p className="tb-muted">{t('about.version', { v: __APP_VERSION__ })}</p>
          <p>{t('about.tagline')}</p>
        </div>
      </Card>

      <Card>
        <dl className="tb-facts">
          <dt>{t('about.author')}</dt>
          <dd>Fuat Yazar</dd>
          <dt>{t('about.license')}</dt>
          <dd>MIT</dd>
          <dt>{t('about.website')}</dt>
          <dd>
            <a href="https://fuatyazar.com/termbox" {...external}>
              fuatyazar.com/termbox
            </a>
          </dd>
          <dt>{t('about.source')}</dt>
          <dd>
            <a href="https://github.com/fuvito/termbox" {...external}>
              github.com/fuvito/termbox
            </a>
          </dd>
        </dl>
      </Card>

      <Card>
        <div className="tb-stack">
          <h2 className="tb-h2">{t('about.more')}</h2>
          <ul className="tb-linkcol">
            {MORE.map(l => (
              <li key={l.key}>
                <a href={l.url} {...external}>
                  {t(l.key)}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </Card>

      <Card>
        <div className="tb-stack">
          <h2 className="tb-h2">{t('about.credits')}</h2>
          {credited.length === 0 && packsWithAuthor.length === 0 ? (
            <p className="tb-small tb-muted">{t('about.noCredits')}</p>
          ) : (
            <ul className="tb-credits">
              {credited.map(s => (
                <li key={s.id}>
                  <span className="tb-small tb-muted">{t('about.glossaryCredits')}</span> <strong>{s.name}</strong>
                  <br />
                  {s.author}
                  {s.authorUrl && /^https?:\/\//.test(s.authorUrl) && (
                    <>
                      {' · '}
                      <a href={s.authorUrl} {...external}>
                        {t('about.visitSource')}
                      </a>
                    </>
                  )}
                </li>
              ))}
              {packsWithAuthor.map(([code, strings]) => (
                <li key={code}>
                  <span className="tb-small tb-muted">{t('about.langPackCredits')}</span> <strong>{code}</strong>
                  <br />
                  {strings._author}
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>

      <nav className="tb-linkrow" aria-label={t('about.title')}>
        {LINKS.map(l => (
          <a key={l.key} href={l.url} {...external}>
            {t(l.key)}
          </a>
        ))}
      </nav>
    </div>
  )
}
