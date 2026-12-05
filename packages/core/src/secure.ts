import type { SecureSourceMeta, TermEntry } from './types'

export interface SealedBlob { iv: string; ct: string }

// The primitives PIN protection needs. `./crypto` implements them with Web Crypto;
// platforms without it supply their own. Both must produce the same bytes.
export interface PinCrypto<Key> {
  generateSaltHex(): string
  generateDekHex(): string
  deriveKeyFromPin(pin: string, saltHex: string): Promise<Key>
  deriveKeyFromRecoveryKey(recoveryKey: string, saltHex: string): Promise<Key>
  importDekHex(dekHex: string): Promise<Key>
  encryptStr(key: Key, plaintext: string): Promise<SealedBlob>
  decryptStr(key: Key, iv: string, ct: string): Promise<string>
  hashStr(value: string): Promise<string>
}

export const PIN_MIN_LENGTH = 4

// Returns the translation key describing what is wrong with a new PIN, if anything.
export function newPinProblem(pin: string, confirm: string): 'pin.error.tooShort' | 'pin.error.noMatch' | null {
  if (pin.length < PIN_MIN_LENGTH) return 'pin.error.tooShort'
  return pin === confirm ? null : 'pin.error.noMatch'
}

export async function sealTerms<K>(crypto: PinCrypto<K>, terms: TermEntry[], dekHex: string): Promise<SealedBlob> {
  return crypto.encryptStr(await crypto.importDekHex(dekHex), JSON.stringify(terms))
}

export async function openTerms<K>(crypto: PinCrypto<K>, blob: SealedBlob, dekHex: string): Promise<TermEntry[]> {
  return JSON.parse(await crypto.decryptStr(await crypto.importDekHex(dekHex), blob.iv, blob.ct)) as TermEntry[]
}

export async function createProtection<K>(
  crypto: PinCrypto<K>, sourceId: string, pin: string, recoveryKey: string, terms: TermEntry[],
): Promise<{ meta: SecureSourceMeta; blob: SealedBlob; dekHex: string }> {
  const dekHex = crypto.generateDekHex()
  const pinSalt = crypto.generateSaltHex()
  const pinEncDek = await crypto.encryptStr(await crypto.deriveKeyFromPin(pin, pinSalt), dekHex)
  const recoverySalt = crypto.generateSaltHex()
  const recoveryEncDek = await crypto.encryptStr(await crypto.deriveKeyFromRecoveryKey(recoveryKey, recoverySalt), dekHex)
  const recoveryKeyHash = await crypto.hashStr(recoveryKey)
  return {
    meta: { sourceId, pinSalt, pinEncDek, recoverySalt, recoveryEncDek, recoveryKeyHash },
    blob: await sealTerms(crypto, terms, dekHex),
    dekHex,
  }
}

// Resolves to the data key, or null when the PIN is wrong.
export async function unlockWithPin<K>(crypto: PinCrypto<K>, meta: SecureSourceMeta, pin: string): Promise<string | null> {
  const key = await crypto.deriveKeyFromPin(pin, meta.pinSalt)
  try {
    return await crypto.decryptStr(key, meta.pinEncDek.iv, meta.pinEncDek.ct)
  } catch {
    return null
  }
}

// Resolves to the data key, or null when the recovery key is wrong.
export async function unlockWithRecoveryKey<K>(
  crypto: PinCrypto<K>, meta: SecureSourceMeta, recoveryKey: string,
): Promise<string | null> {
  // the hash check is quick, so a mistyped key fails before the slow derivation
  if (await crypto.hashStr(recoveryKey) !== meta.recoveryKeyHash) return null
  const key = await crypto.deriveKeyFromRecoveryKey(recoveryKey, meta.recoverySalt)
  return crypto.decryptStr(key, meta.recoveryEncDek.iv, meta.recoveryEncDek.ct)
}

export async function changePin<K>(
  crypto: PinCrypto<K>, meta: SecureSourceMeta, dekHex: string, pin: string,
): Promise<SecureSourceMeta> {
  const pinSalt = crypto.generateSaltHex()
  const pinEncDek = await crypto.encryptStr(await crypto.deriveKeyFromPin(pin, pinSalt), dekHex)
  return { ...meta, pinSalt, pinEncDek }
}
