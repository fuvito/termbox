import * as webCrypto from '@termbox/core/crypto'
import { createProtection, openTerms, unlockWithPin, unlockWithRecoveryKey } from '@termbox/core/secure'
import { describe, expect, it, vi } from 'vitest'
import { generateRecoveryKey, mobileCrypto } from './crypto'

// expo-crypto is native, so Node's Web Crypto stands in for it here. What this
// checks is the adapter: key derivation, byte layout and encoding.
vi.mock('expo-crypto', () => {
  const gcm = async (bytes: Uint8Array) => crypto.subtle.importKey('raw', bytes.slice(), 'AES-GCM', false, ['encrypt', 'decrypt'])
  return {
    getRandomValues: (a: Uint8Array<ArrayBuffer>) => crypto.getRandomValues(a),
    CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
    digest: (algorithm: string, data: Uint8Array<ArrayBuffer>) => crypto.subtle.digest(algorithm, data),
    AESEncryptionKey: { import: async (bytes: Uint8Array) => gcm(bytes) },
    AESSealedData: { fromParts: (iv: Uint8Array, ct: Uint8Array) => ({ iv, ct }) },
    aesEncryptAsync: async (data: Uint8Array<ArrayBuffer>, key: CryptoKey) => {
      const iv = crypto.getRandomValues(new Uint8Array(12))
      const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data))
      return { iv: async () => iv, ciphertext: async () => ct }
    },
    aesDecryptAsync: async (s: { iv: Uint8Array<ArrayBuffer>; ct: Uint8Array<ArrayBuffer> }, key: CryptoKey) =>
      new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: s.iv }, key, s.ct)),
  }
})

const terms = [{ id: 's_0', term: 'API', fullForm: null, definition: 'Türkçe 中文', domain: null, sourceReference: null, aliases: [], sourceId: 's' }]

describe('mobile crypto', () => {
  it('formats recovery keys like the extension', () => {
    expect(generateRecoveryKey()).toMatch(/^([0-9a-f]{4}-){7}[0-9a-f]{4}$/)
  })

  it('protection created on mobile opens with the extension code', async () => {
    const recovery = generateRecoveryKey()
    const { meta, blob, dekHex } = await createProtection(mobileCrypto, 's', 'pin ü', recovery, terms)
    expect(await unlockWithPin(webCrypto, meta, 'pin ü')).toBe(dekHex)
    expect(await unlockWithRecoveryKey(webCrypto, meta, recovery)).toBe(dekHex)
    expect(await openTerms(webCrypto, blob, dekHex)).toEqual(terms)
  })

  it('protection created by the extension code opens on mobile', async () => {
    const recovery = webCrypto.generateRecoveryKey()
    const { meta, blob, dekHex } = await createProtection(webCrypto, 's', '1234', recovery, terms)
    expect(await unlockWithPin(mobileCrypto, meta, '1234')).toBe(dekHex)
    expect(await unlockWithPin(mobileCrypto, meta, '0000')).toBeNull()
    expect(await openTerms(mobileCrypto, blob, dekHex)).toEqual(terms)
  })
})
