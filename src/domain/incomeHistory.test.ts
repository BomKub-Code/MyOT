import { describe, expect, it } from 'vitest'
import { chartScale, incomeHistory, recentCycles, shortBaht } from './incomeHistory'
import type { IncomeItem, OtEntry, Profile } from './types'

const profile: Profile = { salary: 18000, cutoffDay: 20, payday: 25 }
const e = (workDate: string, p: Partial<OtEntry> = {}): OtEntry => ({ workDate, status: 'work', hours1: 0, hours15: 0, hours2: 0, hours3: 0, note: '', ...p })
const items: IncomeItem[] = [
  { id: 'a', name: 'เบี้ยขยัน', amount: 500, perDay: false, sortOrder: 0 },
  { id: 'b', name: 'ค่าอาหาร', amount: 20, perDay: true, sortOrder: 1 },
]

describe('recentCycles', () => {
  it('6 รอบ เรียงเก่า → ใหม่ จบที่รอบของวันที่ให้', () => {
    const cs = recentCycles(profile, '2026-12-14', 6, null)
    expect(cs.map((c) => c.start)).toEqual(['2026-06-21', '2026-07-21', '2026-08-21', '2026-09-21', '2026-10-21', '2026-11-21'])
    expect(cs[5].end).toBe('2026-12-20')
  })

  it('ไม่ย้อนไปก่อนรอบที่เริ่มมีข้อมูล', () => {
    const cs = recentCycles(profile, '2026-12-14', 6, '2026-10-05')
    expect(cs.map((c) => c.start)).toEqual(['2026-09-21', '2026-10-21', '2026-11-21'])
  })
})

describe('incomeHistory', () => {
  it('แยกเงินเดือน / รายได้อื่น / OT ต่อรอบ และรวมตรงกับยอดก่อนหัก', () => {
    const cycles = recentCycles(profile, '2026-12-14', 2, null)
    const entries = [e('2026-11-02', { hours15: 2 }), e('2026-11-03'), e('2026-12-01', { hours15: 4 })]
    const [nov, dec] = incomeHistory(profile, items, entries, cycles, '2026-12-14')
    // 18000 ÷ 30 ÷ 8 = 75 บาท/ชม. → 1.5 เท่า = 112.5
    expect(nov).toMatchObject({ salary: 18000, ot: 225, other: 540, total: 18765 })
    expect(dec).toMatchObject({ salary: 18000, ot: 450, other: 520, total: 18970 })
    expect(dec.total).toBe(dec.summary.total)
  })
})

describe('chartScale', () => {
  it('ขั้นละ 10k สำหรับยอดราว 2–3 หมื่น', () => {
    expect(chartScale(28205)).toEqual({ top: 30000, ticks: [30000, 20000, 10000, 0] })
  })
  it('ยอดน้อยใช้ขั้นเล็กลง และยอด 0 ยังมีแกน', () => {
    expect(chartScale(7200).top).toBe(8000)
    expect(chartScale(0)).toEqual({ top: 1000, ticks: [1000, 0] })
  })
})

it('shortBaht', () => {
  expect([shortBaht(30000), shortBaht(2500), shortBaht(0)]).toEqual(['30k', '2.5k', '0'])
})
