import { describe, expect, it } from 'vitest'
import { cutoffChoices, cycleFor, cycleOf, profileCycleFor, setCutoffOverride, summarizeCycle } from './pay'
import { salaryForDate, selectableCycles } from './salary'
import type { Profile } from './types'

const base: Profile = { salary: 18000, cutoffDay: 20, payday: 5 }
// รอบ ธ.ค. 69 ตัดวันที่ 18 แทน 20
const moved = setCutoffOverride(base, 2026, 12, '2026-12-18')

describe('เลื่อนวันตัดรอบเฉพาะเดือน', () => {
  it('ไม่เลื่อน = เหมือนเดิม', () => {
    expect(cycleFor('2026-12-14', 20)).toMatchObject({ start: '2026-11-21', end: '2026-12-20', month: 12 })
    expect(cycleFor('2026-12-21', 20)).toMatchObject({ start: '2026-12-21', end: '2027-01-20', month: 1 })
    expect(cycleFor('2026-12-14', null)).toMatchObject({ start: '2026-12-01', end: '2026-12-31' })
    expect(cycleFor('2027-02-25', 30)).toMatchObject({ start: '2027-01-31', end: '2027-02-28' }) // เดือนสั้น
  })

  it('รอบที่เลื่อนจบวันใหม่ และรอบหน้าเริ่มวันถัดไป', () => {
    expect(profileCycleFor(moved, '2026-12-14')).toMatchObject({ start: '2026-11-21', end: '2026-12-18', month: 12 })
    expect(profileCycleFor(moved, '2026-12-19')).toMatchObject({ start: '2026-12-19', end: '2027-01-20', month: 1 })
    expect(profileCycleFor(moved, '2026-11-10')).toMatchObject({ start: '2026-10-21', end: '2026-11-20' }) // เดือนอื่นไม่เปลี่ยน
  })

  it('เลื่อนไปหลังวันปกติ (ข้ามเดือน) ก็ได้', () => {
    const p = setCutoffOverride({ ...base, cutoffDay: 28 }, 2026, 12, '2027-01-02')
    expect(profileCycleFor(p, '2027-01-01')).toMatchObject({ start: '2026-11-29', end: '2027-01-02', month: 12 })
    expect(profileCycleFor(p, '2027-01-03')).toMatchObject({ start: '2027-01-03', end: '2027-01-28', month: 1 })
  })

  it('ตัดสิ้นเดือนก็เลื่อนได้', () => {
    const p = setCutoffOverride({ ...base, cutoffDay: null }, 2026, 12, '2026-12-29')
    expect(profileCycleFor(p, '2026-12-30')).toMatchObject({ start: '2026-12-30', end: '2027-01-31', month: 1 })
  })

  it('กลับไปใช้วันปกติ / เลือกวันปกติ = ลบการเลื่อน', () => {
    expect(setCutoffOverride(moved, 2026, 12, null).cutoffOverrides).toEqual({})
    expect(setCutoffOverride(moved, 2026, 12, '2026-12-20').cutoffOverrides).toEqual({})
  })

  it('วันที่เลือกได้: วันปกติ ± 7 วัน', () => {
    const cs = cutoffChoices(2026, 12, 20)
    expect(cs).toHaveLength(15)
    expect(cs[0]).toBe('2026-12-13')
    expect(cs[14]).toBe('2026-12-27')
  })

  it('ค่าที่ห่างจากวันปกติเกิน 7 วัน (เช่น หลังเปลี่ยนวันตัดรอบปกติ) ไม่ถูกใช้', () => {
    const p = { ...moved, cutoffDay: 5 }
    expect(cycleOf(2026, 12, p.cutoffDay, p.cutoffOverrides).end).toBe('2026-12-05')
  })

  it('สรุปรอบ เงินเดือนตามรอบ และรอบที่เลือกได้ ใช้รอบที่เลื่อนแล้ว', () => {
    const entries = [
      { workDate: '2026-12-19', status: 'work' as const, hours15: 2, hours1: 0, hours3: 0, note: '' },
    ]
    const dec = summarizeCycle(moved, [], entries, profileCycleFor(moved, '2026-12-14'))
    const jan = summarizeCycle(moved, [], entries, profileCycleFor(moved, '2026-12-19'))
    expect(dec.hours.hours15).toBe(0) // วันที่ 19 ย้ายไปรอบ ม.ค.
    expect(jan.hours.hours15).toBe(2)
    expect(salaryForDate(moved, '2026-12-19')).toBe(18000)
    expect(selectableCycles('2026-12-19', 20, 1, 1, moved.cutoffOverrides)[1]).toMatchObject({ start: '2026-12-19' })
  })
})
