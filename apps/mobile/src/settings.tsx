import { BUILTIN_STRINGS, createT, type Strings, type TFunc } from '@termbox/core/i18n'
import { DEFAULT_IDLE_LOCK } from '@termbox/core/idle'
import { File, Paths } from 'expo-file-system'
import { getLocales } from 'expo-localization'
import { createContext, type ReactNode, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Appearance } from 'react-native'

export type ThemeChoice = 'system' | 'light' | 'dark'

export const TEXT_SIZE_MIN = -2
export const TEXT_SIZE_MAX = 4

interface Settings {
  theme: ThemeChoice
  textSize: number                  // points added to every font size
  locale: string | null             // null follows the device language
  packs: Record<string, Strings>    // custom language packs by 3-character code
  idleLock: number                  // minutes without a touch before protected glossaries lock while the app is open; -1 never
  copyOnOpen: boolean               // opening a result also copies its definition
  autoLock: number                  // minutes in the background before protected glossaries lock; 0 at once, -1 never
}

const DEFAULTS: Settings = { theme: 'system', textSize: 0, locale: null, packs: {}, copyOnOpen: true, idleLock: DEFAULT_IDLE_LOCK, autoLock: 5 }

interface SettingsValue extends Settings {
  t: TFunc
  update: (fn: (settings: Settings) => Partial<Settings>) => Promise<void>
}

const SettingsCtx = createContext<SettingsValue | null>(null)

const settingsFile = () => new File(Paths.document, 'termbox-settings.json')

async function readSettings(): Promise<Settings> {
  const file = settingsFile()
  if (!file.exists) return DEFAULTS
  return { ...DEFAULTS, ...JSON.parse(await file.text()) as Partial<Settings> }
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings | null>(null)
  const current = useRef(DEFAULTS)
  const queue = useRef(Promise.resolve())

  useEffect(() => {
    readSettings().catch(() => DEFAULTS).then(loaded => {
      current.current = loaded
      setSettings(loaded)
    })
  }, [])

  // also applies the choice to system dialogs and the keyboard
  useEffect(() => {
    if (settings) Appearance.setColorScheme(settings.theme === 'system' ? 'unspecified' : settings.theme)
  }, [settings])

  const update = useMemo<SettingsValue['update']>(() => fn => {
    const run = queue.current.then(async () => {
      const next = { ...current.current, ...fn(current.current) }
      const file = settingsFile()
      if (!file.exists) file.create()
      await file.write(JSON.stringify(next))
      current.current = next
      setSettings(next)
    })
    queue.current = run.catch(() => {})
    return run
  }, [])

  const t = useMemo(() => {
    const code = settings?.locale ?? getLocales()[0].languageCode ?? 'en'
    return createT(BUILTIN_STRINGS[code] ?? settings?.packs[code] ?? BUILTIN_STRINGS.en, code)
  }, [settings?.locale, settings?.packs])

  if (!settings) return null
  return <SettingsCtx.Provider value={{ ...settings, t, update }}>{children}</SettingsCtx.Provider>
}

export function useSettings(): SettingsValue {
  const value = useContext(SettingsCtx)
  if (!value) throw new Error('useSettings needs a SettingsProvider')
  return value
}
