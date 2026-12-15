import { describe, expect, it } from 'vitest'
import { ageFromBirthYear, birthYearFromAge, cleanName, parseAge } from './person'

describe('ชื่อ', () => {
  it('ตัดช่องว่างหัวท้ายและช่องว่างซ้ำ', () => expect(cleanName('  สม   ชาย ')).toBe('สม ชาย'))
  it('ว่างหรือยาวเกิน 30 ตัว = ใช้ไม่ได้', () => {
    expect(cleanName('   ')).toBeNull()
    expect(cleanName('ก'.repeat(31))).toBeNull()
    expect(cleanName('ก'.repeat(30))).toBe('ก'.repeat(30))
  })
})

describe('อายุ (ไม่บังคับ)', () => {
  it.each([['', null], ['28', 28], [' 15 ', 15], ['80', 80]])('"%s" → %s', (s, v) => expect(parseAge(s)).toBe(v))
  it.each(['14', '81', '2.5', 'abc', '-3', '1000'])('"%s" → ใช้ไม่ได้', (s) => expect(parseAge(s)).toBeUndefined())
})

describe('ถามอายุ เก็บปีเกิด', () => {
  it('อายุ 28 ในปี 2026 → เกิด 1998 · ปีหน้าอายุขึ้นเป็น 29 เอง', () => {
    const y = birthYearFromAge(28, '2026-12-15')
    expect(y).toBe(1998)
    expect(ageFromBirthYear(y, '2026-12-15')).toBe(28)
    expect(ageFromBirthYear(y, '2027-03-01')).toBe(29)
  })
})
