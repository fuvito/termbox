import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { SearchScreen } from './src/SearchScreen'

export default function App() {
  return (
    <SafeAreaProvider>
      <SearchScreen />
      <StatusBar style="light" />
    </SafeAreaProvider>
  )
}
