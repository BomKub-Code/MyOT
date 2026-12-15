import { describe, expect, it } from 'vitest'
import { deleteEffect } from './deleteEntry'
import type { OtEntry, Profile } from './types'

const profile = (p: Partial<Profile>): Profile =>
  ({ payType: 'daily', salary: 800, cutoffDay: null, payday: null, startedOn: '2026-12-14', ...p }) as Profile
const entry = (workDate: string, p: Partial<OtEntry> = {}): OtEntry =>
  ({ workDate, status: 'work', hours1: 0, hours15: 0, hours2: 0, hours3: 0, note: '', ...p }) as OtEntry

describe('ผลของการลบบันทึก', () => {
  it('รายเดือน หรือรายวันที่ค่าแรงไม่เปลี่ยน: ไม่มีคำเตือน', () => {
    expect(deleteEffect(profile({ payType: 'monthly' }), entry('2026-12-15', { status: 'leave' }))).toBeNull()
    expect(deleteEffect(profile({}), entry('2026-12-15', { hours15: 2 }))).toBeNull()
  })
  it('รายวัน ลบวันลาในวันทำงาน: กลับไปนับค่าแรง', () => {
    expect(deleteEffect(profile({}), entry('2026-12-15', { status: 'leave' }))).toBe('countsAsWork')
  })
  it('รายวัน ลบวันทำงานก่อนวันที่เริ่มใช้แอป: ค่าแรงวันนั้นหายไป', () => {
    expect(deleteEffect(profile({}), entry('2026-12-02'))).toBe('losesWage')
  })
  it('วันก่อนรอบแรก: ลบแล้วลงใหม่ไม่ได้', () => {
    expect(deleteEffect(profile({}), entry('2026-11-20'))).toBe('locked')
    expect(deleteEffect(profile({ payType: 'monthly' }), entry('2026-11-20'))).toBe('locked')
  })
})
