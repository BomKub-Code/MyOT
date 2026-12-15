import { describe, expect, it } from 'vitest'
import { cycleFor, paydayText, weeklyOt } from './pay'
import type { OtEntry } from './types'

const e = (workDate: string, h: Partial<OtEntry>): OtEntry => ({ workDate, status: 'work', hours15: 0, hours1: 0, hours3: 0, note: '', ...h })

const entries = [
  ...['01', '02', '03', '04', '07', '08', '09', '10'].map((d) => e(`2026-12-${d}`, { hours15: 2 })),
  ...['05', '06', '12', '13'].map((d) => e(`2026-12-${d}`, { status: 'off', hours1: 8, hours3: 3 })),
]
const cycle = cycleFor('2026-12-18', 20)

describe('weeklyOt', () => {
  it('รวมชั่วโมงทุกเรท สัปดาห์ที่ยังไม่ถึงเป็น null', () => {
    expect(weeklyOt(cycle, entries, '2026-12-18').map((w) => w.hours)).toEqual([0, 8, 30, 22, null])
  })
})

describe('paydayText', () => {
  it('อีก 13 วัน', () => expect(paydayText('2026-12-31', '2026-12-18').label).toBe('อีก 13 วัน'))
  it('วันนี้', () => expect(paydayText('2026-12-31', '2026-12-31').label).toBe('วันนี้'))
  it('เข้าแล้ว', () => expect(paydayText('2026-12-31', '2027-01-02').label).toBe('เข้าแล้ว'))
})
