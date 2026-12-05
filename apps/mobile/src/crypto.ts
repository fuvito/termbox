// PIN protection primitives for mobile, byte-compatible with @termbox/core/crypto.
// AES-GCM, SHA-256 and random numbers are native (expo-crypto). PBKDF2 is not
// available natively in Expo Go, so it runs in JavaScript and takes several seconds.
import { pbkdf2Async } from '@noble/hashes/pbkdf2.js'
import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js'
import type { PinCrypto, SealedBlob } from '@termbox/core/secure'
import {
  AESEncryptionKey, AESSealedData, aesDecryptAsync, aesEncryptAsync,
  CryptoDigestAlgorithm, digest, getRandomValues,
} from 'expo-crypto'

const PBKDF2_ITER = 100_000    // must match @termbox/core/crypto
const TAG_BYTES = 16

const randomHex = (bytes: number) => bytesToHex(getRandomValues(new Uint8Array(bytes)))

// yields to the interface every few milliseconds so progress can be shown
const derive = (secret: string, saltHex: string) =>
  pbkdf2Async(sha256, utf8ToBytes(secret), hexToBytes(saltHex), { c: PBKDF2_ITER, dkLen: 32, asyncTick: 20 })

export const generateRecoveryKey = (): string => (randomHex(16).match(/.{4}/g) as string[]).join('-')

export const mobileCrypto: PinCrypto<Uint8Array> = {
  generateSaltHex: () => randomHex(16),
  generateDekHex: () => randomHex(32),
  deriveKeyFromPin: derive,
  deriveKeyFromRecoveryKey: derive,
  importDekHex: async dekHex => hexToBytes(dekHex),

  async encryptStr(key, plaintext): Promise<SealedBlob> {
    const sealed = await aesEncryptAsync(utf8ToBytes(plaintext), await AESEncryptionKey.import(key))
    return {
      iv: bytesToHex(await sealed.iv('bytes') as Uint8Array),
      ct: bytesToHex(await sealed.ciphertext({ encoding: 'bytes', includeTag: true }) as Uint8Array),
    }
  },

  async decryptStr(key, iv, ct) {
    const sealed = AESSealedData.fromParts(hexToBytes(iv), hexToBytes(ct), TAG_BYTES)
    const plain = await aesDecryptAsync(sealed, await AESEncryptionKey.import(key))
    return new TextDecoder().decode(plain as Uint8Array)
  },

  async hashStr(value) {
    return bytesToHex(new Uint8Array(await digest(CryptoDigestAlgorithm.SHA256, utf8ToBytes(value))))
  },
}
