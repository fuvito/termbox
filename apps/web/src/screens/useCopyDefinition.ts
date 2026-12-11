import { plain, useT } from '../i18n'
import { useToast } from '../ui'

// Copies a definition and says so (or says it failed). Used when a result is opened and the
// "copy when opening a result" setting is on; it must run inside the click, not later.
export function useCopyDefinition(): (definition: string) => void {
  const t = useT()
  const toast = useToast()
  return definition => {
    navigator.clipboard.writeText(definition).then(
      () => toast(plain(t('search.copied'))),
      () => toast(t('search.copyFailed')),
    )
  }
}
