import '@fontsource-variable/inter'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { I18nContext } from '../i18n'
import '../styles.css'
import { applyTheme, systemTheme } from '../theme'
import { ToastProvider } from '../ui'
import { EmbedApp } from './EmbedApp'
import { EMBED_LANGUAGES, loadEmbedT } from './locale'
import { parseEmbedParams } from './params'

// Entry of the embeddable page (embed.html). A separate, smaller bundle than the app: no settings,
// backup, editor or PIN code, and no storage.
const params = parseEmbedParams(window.location.search, EMBED_LANGUAGES)
applyTheme(params.theme === 'auto' ? systemTheme() : params.theme)
if (params.theme === 'auto' && typeof matchMedia === 'function') {
  // follow the visitor's light or dark setting, also when it changes while the page is open
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyTheme(systemTheme()))
}
document.documentElement.lang = params.lang

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root')
loadEmbedT(params.lang).then(t =>
  createRoot(root).render(
    <StrictMode>
      <I18nContext.Provider value={t}>
        <ToastProvider>
          <EmbedApp params={params} />
        </ToastProvider>
      </I18nContext.Provider>
    </StrictMode>,
  ),
)
