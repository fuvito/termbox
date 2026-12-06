import { describe, expect, it } from 'vitest'
import { plainLabel } from './labels'

describe('plainLabel', () => {
  it('drops a leading symbol and space', () => {
    expect(plainLabel('✏ Edit')).toBe('Edit')
    expect(plainLabel('✕ Löschen')).toBe('Löschen')
    expect(plainLabel('✓ 已复制')).toBe('已复制')
  })
  it('keeps plain labels', () => {
    expect(plainLabel('Copy')).toBe('Copy')
    expect(plainLabel('Sao chép')).toBe('Sao chép')
  })
})
