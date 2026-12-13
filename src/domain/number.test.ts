import { describe, expect, it } from 'vitest'
import { formatAmountInput, parseAmount } from './number'

describe('parseAmount', () => {
  it.each([
    ['18000', 18000],
    ['18,000', 18000],
    [' 1,000.50 ', 1000.5],
    ['20บาท', 20],
    ['0', 0],
  ])('%s → %d', (input, expected) => {
    expect(parseAmount(input)).toBe(expected)
  })
  it.each(['', '  ', 'abc', '-5', '1.234', '1e3'])('"%s" → null', (input) => {
    expect(parseAmount(input)).toBeNull()
  })
})

describe('formatAmountInput', () => {
  it('18000 → 18,000', () => expect(formatAmountInput(18000)).toBe('18,000'))
  it('20.5 → 20.5', () => expect(formatAmountInput(20.5)).toBe('20.5'))
})
