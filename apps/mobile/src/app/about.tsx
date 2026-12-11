import Constants from 'expo-constants'
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Column } from '../Column'
import { useLibrary } from '../LibraryContext'
import { useSettings } from '../settings'
import { type Theme, useStyles } from '../theme'

const REPO = 'https://github.com/fuvito/termbox'

// "1.0.0 (8)": the version and the build number, as TestFlight shows them. In Expo Go (the simulator while
// developing) there is no build of ours, only the live code.
function versionText(): string {
  const version = Constants.expoConfig?.version ?? ''
  const build = Constants.executionEnvironment === 'storeClient' ? 'Expo Go' : Constants.nativeBuildVersion
  return build ? `${version} (${build})` : version
}

export default function AboutScreen() {
  const { t, packs } = useSettings()
  const s = useStyles(makeStyles)
  const { library } = useLibrary()
  const credited = (library?.sources ?? []).filter(x => x.author)
  const packCredits = Object.entries(packs).filter(([, strings]) => strings._author)

  const open = (url: string) => { Linking.openURL(url).catch(() => {}) }
  // author links come from imported files, so only web addresses are opened
  const isWeb = (url: string | null): url is string => /^https?:\/\//i.test(url ?? '')

  const link = (label: string, url: string) => (
    <Pressable key={label} onPress={() => open(url)} hitSlop={8} accessibilityRole="link">
      <Text style={s.link}>{label}</Text>
    </Pressable>
  )

  const row = (label: string, value: string, url?: string) => (
    <View style={s.row}>
      <Text style={s.label}>{label}</Text>
      {url ? link(value, url) : <Text style={s.value}>{value}</Text>}
    </View>
  )

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={s.screen}>
      <Column>
      <ScrollView contentContainerStyle={s.content}>
        <Image source={require('../../assets/icon.png')} style={s.logo} />
        <Text style={s.title} accessibilityRole="header">TermBox</Text>
        <Text style={s.label}>{t('about.version', { v: versionText() })}</Text>
        <Text style={s.tagline}>{t('about.tagline')}</Text>

        <View style={s.table}>
          {row(t('about.author'), 'Fuat Yazar')}
          {row(t('about.license'), 'MIT')}
          {row(t('about.website'), 'fuatyazar.com/termbox', 'https://fuatyazar.com/termbox')}
          {row(t('about.source'), 'github.com/fuvito/termbox', REPO)}
        </View>

        {(credited.length > 0 || packCredits.length > 0) && (
          <View style={s.table}>
            <Text style={s.section} accessibilityRole="header">{t('about.credits')}</Text>
            {credited.map(x => (
              <View key={x.id} style={s.credit}>
                <Text style={s.value}>{x.name}</Text>
                <View style={s.creditRow}>
                  <Text style={s.label}>{x.author}</Text>
                  {isWeb(x.authorUrl) && link(t('about.visitSource'), x.authorUrl)}
                </View>
              </View>
            ))}
            {packCredits.map(([code, strings]) => (
              <View key={code} style={s.credit}>
                <Text style={s.value}>{t('about.langPackCredits')} · {code}</Text>
                <Text style={s.label}>{strings._author}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={s.links}>
          {link(t('about.userGuide'), `${REPO}/blob/main/USER-GUIDE.md`)}
          {link(t('about.whatsNew'), `${REPO}/blob/main/CHANGELOG.md`)}
          {link(t('about.privacyPolicy'), `${REPO}/blob/main/PRIVACY.md`)}
          {link(t('about.termsConditions'), `${REPO}/blob/main/TERMS.md`)}
        </View>
      </ScrollView>
      </Column>
    </SafeAreaView>
  )
}

const makeStyles = (c: Theme) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  content: { alignItems: 'center', padding: 20, gap: 8 },
  logo: { width: 72, height: 72, borderRadius: 16 },
  title: { color: c.text, fontSize: 24, fontWeight: '700' },
  tagline: { color: c.secondary, fontSize: 14, lineHeight: 21, textAlign: 'center', maxWidth: 300 },
  table: { alignSelf: 'stretch', marginTop: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: c.border },
  label: { color: c.muted, fontSize: 14 },
  value: { color: c.text, fontSize: 14, fontWeight: '500' },
  link: { color: c.primary, fontSize: 14 },
  section: { color: c.muted, fontSize: 12, fontWeight: '700' },
  credit: { paddingVertical: 10, gap: 4, borderBottomWidth: 1, borderBottomColor: c.border },
  creditRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 16, marginTop: 24 },
})
