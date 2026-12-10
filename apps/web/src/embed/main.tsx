import '@fontsource-variable/inter'
import { BUILTIN_STRINGS } from '@termbox/core/i18n'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { I18nProvider } from '../i18n'
import '../styles.css'
import { applyTheme, systemTheme } from '../theme'
import { ToastProvider } from '../ui'
import { EmbedApp } from './EmbedApp'
import { parseEmbedParams } from './params'

// Entry of the embeddable page (embed.html). A separate, smaller bundle than the app: no settings,
// backup, editor or PIN code, and no storage.
const params = parseEmbedParams(window.location.search, Object.keys(BUILTIN_STRINGS))
applyTheme(params.theme === 'auto' ? systemTheme() : params.theme)
if (params.theme === 'auto' && typeof matchMedia === 'function') {
  // follow the visitor's light or dark setting, also when it changes while the page is open
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyTheme(systemTheme()))
}
document.documentElement.lang = params.lang

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root')
createRoot(root).render(
  <StrictMode>
    <I18nProvider locale={params.lang}>
      <ToastProvider>
        <EmbedApp params={params} />
      </ToastProvider>
    </I18nProvider>
  </StrictMode>,
)
