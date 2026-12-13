import { describe, expect, it } from 'vitest'
import { currentWeekIndex, cycleFor, paydayText, weeklyOt } from './pay'
import type { OtEntry } from './types'

const e = (workDate: string, h: Partial<OtEntry>): OtEntry => ({ workDate, status: 'work', hours15: 0, hours1: 0, hours3: 0, note: '', ...h })

const entries = [
  ...['01', '02', '03', '04', '07', '08', '09', '10'].map((d) => e(`2026-12-${d}`, { hours15: 2 })),
  ...['05', '06', '12', '13'].map((d) => e(`2026-12-${d}`, { status: 'off', hours1: 8, hours3: 3 })),
]
const cycle = cycleFor('2026-12-18', 20)

describe('weeklyOt (ตรงกับแบบร่าง)', () => {
  it('21–27 พ.ย. = 0, 28 พ.ย.–4 ธ.ค. = 900, 5–11 = 3,450, 12–18 = 2,550, 19–20 ยังไม่ถึง', () => {
    expect(weeklyOt(cycle, entries, 75, '2026-12-18').map((w) => w.amount)).toEqual([0, 900, 3450, 2550, null])
  })
  it('สัปดาห์ปัจจุบันคือ 12–18 ธ.ค.', () => {
    expect(currentWeekIndex(weeklyOt(cycle, entries, 75, '2026-12-18'), '2026-12-18')).toBe(3)
  })
  it('รอบเก่าเลือกสัปดาห์สุดท้าย', () => {
    expect(currentWeekIndex(weeklyOt(cycle, entries, 75, '2027-02-01'), '2027-02-01')).toBe(4)
  })
})

describe('paydayText', () => {
  it('อีก 13 วัน', () => expect(paydayText('2026-12-31', '2026-12-18').label).toBe('อีก 13 วัน'))
  it('วันนี้', () => expect(paydayText('2026-12-31', '2026-12-31').label).toBe('วันนี้'))
  it('เข้าแล้ว', () => expect(paydayText('2026-12-31', '2027-01-02').label).toBe('เข้าแล้ว'))
})
