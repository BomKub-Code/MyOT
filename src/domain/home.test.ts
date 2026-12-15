import { describe, expect, it } from 'vitest'
import { daySummary, greeting } from './home'
import type { OtEntry, Profile } from './types'

const profile = (p: Partial<Profile> = {}): Profile => ({ payType: 'monthly', salary: 18000, cutoffDay: null, payday: null, ...p })
const entry = (workDate: string, p: Partial<OtEntry> = {}): OtEntry => ({ workDate, status: 'work', hours1: 0, hours15: 0, hours2: 0, hours3: 0, note: '', ...p })

describe('หน้าหลัก', () => {
  it('ทักทายตามเวลา', () => {
    expect([2, 8, 13, 17, 21].map(greeting)).toEqual(['สวัสดี', 'สวัสดีตอนเช้า', 'สวัสดีตอนบ่าย', 'สวัสดีตอนเย็น', 'สวัสดีตอนค่ำ'])
  })
  it('สรุปของวัน: รายเดือนคิดเฉพาะโอที รายวันรวมค่าแรง', () => {
    expect(daySummary(profile(), entry('2026-12-15', { hours15: 2 }))).toEqual({ text: 'โอที 2 ชม.', amount: 225 })
    expect(daySummary(profile(), entry('2026-12-15'))).toEqual({ text: 'ไปทำงาน ไม่มีโอที', amount: 0 })
    const daily = profile({ payType: 'daily', salary: 800 })
    expect(daySummary(daily, entry('2026-12-15'))).toEqual({ text: 'ไปทำงาน ไม่มีโอที', amount: 800 })
    expect(daySummary(daily, entry('2026-12-13', { status: 'off', hours2: 8 }))).toEqual({ text: 'ทำงานวันหยุด 8 ชม.', amount: 1600 })
    expect(daySummary(daily, entry('2026-12-15', { status: 'leave' })).text).toBe('ลา')
  })
})
