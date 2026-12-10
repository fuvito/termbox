import * as crypto from '@termbox/core/crypto'
import {
  changePin,
  createProtection,
  openTerms,
  type PinCrypto,
  unlockWithPin,
  unlockWithRecoveryKey,
} from '@termbox/core/secure'
import type { Library } from './library'
import type { Store } from './storage/store'

// PIN protection of one glossary, on top of the shared code in packages/core/src/secure.ts (the same
// encryption as the extension and the iPhone app). The terms of a protected glossary are stored
// encrypted; the key is kept in this tab's session after unlocking, so closing the tab or the
// browser locks everything again.

const webCrypto: PinCrypto<CryptoKey> = {
  generateSaltHex: crypto.generateSaltHex,
  generateDekHex: crypto.generateDekHex,
  deriveKeyFromPin: crypto.deriveKeyFromPin,
  deriveKeyFromRecoveryKey: crypto.deriveKeyFromRecoveryKey,
  importDekHex: crypto.importDekHex,
  encryptStr: crypto.encryptStr,
  decryptStr: crypto.decryptStr,
  hashStr: crypto.hashStr,
}

export const newRecoveryKey = crypto.generateRecoveryKey

const withSource = (library: Library, id: string, change: (s: Library['sources'][number]) => Library['sources'][number]): Library => ({
  ...library,
  sources: library.sources.map(s => (s.id === id ? change(s) : s)),
})

// Which of the protected glossaries are open right now.
export async function unlockedIds(store: Store, library: Pick<Library, 'sources'>): Promise<string[]> {
  const open: string[] = []
  for (const s of library.sources) if (s.secured && (await store.getSessionDek(s.id))) open.push(s.id)
  return open
}

// Encrypts the glossary's terms, removes the readable copy, and leaves it unlocked.
export async function addProtection(
  store: Store,
  library: Library,
  sourceId: string,
  pin: string,
  recoveryKey: string,
): Promise<Library> {
  const source = library.sources.find(s => s.id === sourceId)
  if (!source || source.secured) throw new Error('This glossary cannot be protected')
  const terms = await store.getTerms(sourceId)
  const { meta, blob, dekHex } = await createProtection(webCrypto, sourceId, pin, recoveryKey, terms)
  await store.setSecureMeta(meta)
  await store.setSecureBlob(sourceId, blob)
  await store.setSessionDek(sourceId, dekHex)
  const next = withSource(library, sourceId, s => ({ ...s, secured: true }))
  await store.setSources(next.sources)
  await store.deleteTerms(sourceId) // only after everything encrypted was saved
  return next
}

// True when the PIN is right (and the glossary is now unlocked).
export async function unlock(store: Store, sourceId: string, pin: string): Promise<boolean> {
  const meta = await store.getSecureMeta(sourceId)
  if (!meta) throw new Error('No protection data for this glossary')
  const dek = await unlockWithPin(webCrypto, meta, pin)
  if (!dek) return false
  await store.setSessionDek(sourceId, dek)
  return true
}

export const lockNow = (store: Store, sourceId: string): Promise<void> => store.clearSessionDek(sourceId)

// True when the recovery key is right.
export async function checkRecoveryKey(store: Store, sourceId: string, recoveryKey: string): Promise<boolean> {
  const meta = await store.getSecureMeta(sourceId)
  if (!meta) return false
  try {
    return (await unlockWithRecoveryKey(webCrypto, meta, recoveryKey.trim())) !== null
  } catch {
    return false
  }
}

// Sets a new PIN with the recovery key; the glossary is unlocked afterwards. The recovery key stays valid.
export async function resetPin(store: Store, sourceId: string, recoveryKey: string, newPin: string): Promise<void> {
  const meta = await store.getSecureMeta(sourceId)
  if (!meta) throw new Error('No protection data for this glossary')
  const dek = await unlockWithRecoveryKey(webCrypto, meta, recoveryKey.trim())
  if (!dek) throw new Error('Invalid recovery key')
  await store.setSecureMeta(await changePin(webCrypto, meta, dek, newPin))
  await store.setSessionDek(sourceId, dek)
}

// Decrypts the glossary for good. It has to be unlocked first.
export async function removeProtection(store: Store, library: Library, sourceId: string): Promise<Library> {
  const dek = await store.getSessionDek(sourceId)
  const blob = await store.getSecureBlob(sourceId)
  if (!dek || !blob) throw new Error('Unlock this glossary first')
  const terms = await openTerms(webCrypto, blob, dek)
  await store.setTerms(sourceId, terms)
  const next = withSource(library, sourceId, s => ({ ...s, secured: false }))
  await store.setSources(next.sources)
  await store.deleteEncryptedBlob(sourceId)
  await store.deleteSecureMeta(sourceId)
  await store.clearSessionDek(sourceId)
  return next
}
