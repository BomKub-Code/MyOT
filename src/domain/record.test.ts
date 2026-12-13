import { describe, expect, it } from 'vitest'
import { isISODate } from './dates'
import { defaultStatusFor, formatHours } from './pay'

describe('defaultStatusFor', () => {
  it('ศุกร์ 18 ธ.ค. 2569 เป็นวันทำงาน', () => expect(defaultStatusFor('2026-12-18')).toBe('work'))
  it('เสาร์ 19 ธ.ค. 2569 เป็นวันหยุด', () => expect(defaultStatusFor('2026-12-19')).toBe('off'))
  it('อาทิตย์ 20 ธ.ค. 2569 เป็นวันหยุด', () => expect(defaultStatusFor('2026-12-20')).toBe('off'))
})

describe('isISODate', () => {
  it.each(['2026-12-18', '2024-02-29'])('%s ถูกต้อง', (s) => expect(isISODate(s)).toBe(true))
  it.each(['2026-13-01', '2026-02-30', '18-12-2026', 'today', undefined])('%s ไม่ถูกต้อง', (s) =>
    expect(isISODate(s)).toBe(false),
  )
})

describe('formatHours', () => {
  it.each([[2, '2'], [2.5, '2.5'], [0, '0']])('%d → %s', (h, s) => expect(formatHours(h)).toBe(s))
})
