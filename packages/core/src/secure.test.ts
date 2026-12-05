import { describe, expect, it } from 'vitest'
import * as webCrypto from './crypto'
import { changePin, createProtection, newPinProblem, openTerms, unlockWithPin, unlockWithRecoveryKey } from './secure'
import type { TermEntry } from './types'

const terms: TermEntry[] = [{
  id: 's_0', term: 'API', fullForm: null, definition: 'Türkçe 中文', domain: null, sourceReference: null, aliases: [], sourceId: 's',
}]

describe('newPinProblem', () => {
  it('checks length and confirmation', () => {
    expect(newPinProblem('123', '123')).toBe('pin.error.tooShort')
    expect(newPinProblem('1234', '1235')).toBe('pin.error.noMatch')
    expect(newPinProblem('1234', '1234')).toBeNull()
  })
})

describe('PIN protection', () => {
  const recovery = webCrypto.generateRecoveryKey()
  const created = createProtection(webCrypto, 's', '1234', recovery, terms)

  it('unlocks with the PIN and reads the terms back', async () => {
    const { meta, blob, dekHex } = await created
    expect(await unlockWithPin(webCrypto, meta, '1234')).toBe(dekHex)
    expect(await openTerms(webCrypto, blob, dekHex)).toEqual(terms)
    expect(blob.ct).not.toContain('API')
  })

  it('rejects a wrong PIN or recovery key', async () => {
    const { meta } = await created
    expect(await unlockWithPin(webCrypto, meta, '9999')).toBeNull()
    expect(await unlockWithRecoveryKey(webCrypto, meta, 'wrong')).toBeNull()
  })

  it('sets a new PIN after recovery, keeping the same data key', async () => {
    const { meta, dekHex } = await created
    expect(await unlockWithRecoveryKey(webCrypto, meta, recovery)).toBe(dekHex)
    const next = await changePin(webCrypto, meta, dekHex, '5678')
    expect(await unlockWithPin(webCrypto, next, '5678')).toBe(dekHex)
    expect(await unlockWithPin(webCrypto, next, '1234')).toBeNull()
  })
})
