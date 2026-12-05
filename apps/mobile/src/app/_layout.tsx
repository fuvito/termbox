import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { LibraryProvider } from '../LibraryContext'
import { SettingsProvider, useSettings } from '../settings'
import { BRAND, useTheme } from '../theme'

export default function RootLayout() {
  return (
    <SettingsProvider>
      <LibraryProvider>
        <Screens />
      </LibraryProvider>
    </SettingsProvider>
  )
}

function Screens() {
  const theme = useTheme()
  const { t } = useSettings()
  return (
    <>
      <Stack screenOptions={{
        headerStyle: { backgroundColor: BRAND },
        headerTintColor: '#fff',
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: theme.bg },
      }}>
        <Stack.Screen name="index" options={{ title: 'TermBox' }} />
        <Stack.Screen name="sources" options={{ title: t('sources.title') }} />
        <Stack.Screen name="source/[id]" options={{ title: '' }} />
        <Stack.Screen name="new-glossary" options={{ title: t('sources.btn.newGlossary').replace('+ ', '') }} />
        <Stack.Screen name="term" options={{ title: t('sources.addTerm.title') }} />
        <Stack.Screen name="browse" options={{ title: t('browse.title') }} />
        <Stack.Screen name="import" options={{ title: t('import.title') }} />
        <Stack.Screen name="pin" options={{ title: '' }} />
        <Stack.Screen name="settings" options={{ title: t('settings.title') }} />
        <Stack.Screen name="about" options={{ title: t('about.title') }} />
      </Stack>
      <StatusBar style="light" />
    </>
  )
}
