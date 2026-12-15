import { describe, expect, it } from 'vitest'
import { ageOf, cleanName, parseBirth } from './person'

describe('ชื่อ', () => {
  it('ตัดช่องว่างหัวท้ายและช่องว่างซ้ำ', () => expect(cleanName('  สม   ชาย ')).toBe('สม ชาย'))
  it('ว่างหรือยาวเกิน 30 ตัว = ใช้ไม่ได้', () => {
    expect(cleanName('   ')).toBeNull()
    expect(cleanName('ก'.repeat(31))).toBeNull()
    expect(cleanName('ก'.repeat(30))).toBe('ก'.repeat(30))
  })
})

describe('วันเกิด (ไม่บังคับ)', () => {
  it('เว้นว่างได้ และผู้ใช้เก่าที่มีแค่ปีเก็บแค่ปีต่อได้', () => {
    expect(parseBirth({ day: null, month: null, year: null })).toEqual({ birthDate: null, birthYear: null })
    expect(parseBirth({ day: null, month: null, year: 1998 })).toEqual({ birthDate: null, birthYear: 1998 })
  })
  it('ครบ 3 ช่อง', () => expect(parseBirth({ day: 5, month: 2, year: 1998 })).toEqual({ birthDate: '1998-02-05', birthYear: 1998 }))
  it('ไม่ครบ หรือวันที่ไม่มีจริง = มีข้อความบอก', () => {
    expect(parseBirth({ day: 5, month: null, year: 1998 })).toHaveProperty('error')
    expect(parseBirth({ day: 31, month: 2, year: 1998 })).toHaveProperty('error')
  })
  it('อายุขึ้นตามวันเกิดจริง', () => {
    expect(ageOf({ birthDate: '1998-12-16' }, '2026-12-15')).toBe(27)
    expect(ageOf({ birthDate: '1998-12-15' }, '2026-12-15')).toBe(28)
    expect(ageOf({ birthYear: 1998 }, '2026-12-15')).toBe(28)
    expect(ageOf({})).toBeNull()
  })
})
