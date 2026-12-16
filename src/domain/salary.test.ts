import { describe, expect, it } from 'vitest'
import { cycleFor, summarizeCycle } from './pay'
import { profileFromRow, profileToRow } from '../data/mappers'
import {
  hasWage, hourlyRateForDate, removeSalaryChange, removeWage, salaryForCycle, salaryForDate, salaryHistory, selectableCycles, setPayType, setSalary,
} from './salary'
import type { OtEntry, Profile } from './types'

const base: Profile = { salary: 18000, cutoffDay: 20, payday: 5 }
const raised = setSalary(base, 19000, '2026-12-21') // รอบ ม.ค. 70 เป็นต้นไป

describe('เงินเดือนตามรอบ', () => {
  it('ไม่เคยเปลี่ยน ใช้เงินเดือนตั้งต้น', () => {
    expect(salaryForDate(base, '2027-05-01')).toBe(18000)
  })

  it('รอบก่อนเปลี่ยนใช้ค่าเดิม รอบที่เปลี่ยนและหลังจากนั้นใช้ค่าใหม่', () => {
    expect(salaryForDate(raised, '2026-12-20')).toBe(18000)
    expect(salaryForDate(raised, '2026-12-21')).toBe(19000)
    expect(salaryForDate(raised, '2027-03-10')).toBe(19000)
  })

  it('ทั้งรอบใช้ค่าเดียว แม้วันเริ่มใช้จะอยู่กลางรอบ (เช่น หลังเปลี่ยนวันตัดรอบ)', () => {
    const p = setSalary(base, 19000, '2027-01-05')
    expect(salaryForCycle(p, cycleFor('2026-12-25', 20))).toBe(19000)
    expect(salaryForDate(p, '2026-12-21')).toBe(19000)
  })

  it('เปลี่ยนรอบเดิมซ้ำ = แทนที่ ไม่เพิ่มรายการ', () => {
    const p = setSalary(raised, 19500, '2026-12-21')
    expect(p.salaryChanges).toEqual([{ from: '2026-12-21', salary: 19500 }])
  })

  it('การเปลี่ยนในรอบถัดไปยังอยู่ เมื่อแก้รอบก่อนหน้า', () => {
    const p = setSalary(setSalary(raised, 20000, '2027-06-21'), 18500, '2026-10-21')
    expect(p.salaryChanges?.map((c) => c.from)).toEqual(['2026-10-21', '2026-12-21', '2027-06-21'])
    expect(salaryForDate(p, '2026-11-01')).toBe(18500)
    expect(salaryForDate(p, '2027-07-01')).toBe(20000)
  })

  it('ตัดรายการที่ค่าไม่ได้เปลี่ยน', () => {
    expect(setSalary(base, 18000, '2026-12-21').salaryChanges).toEqual([])
    const p = setSalary(raised, 19000, '2027-02-21')
    expect(p.salaryChanges).toEqual([{ from: '2026-12-21', salary: 19000 }])
  })

  it('"ทุกรอบ" แก้ค่าตั้งต้นและล้างประวัติ', () => {
    const p = setSalary(raised, 18200, null)
    expect(p).toMatchObject({ salary: 18200, salaryChanges: [] })
    expect(salaryForDate(p, '2027-03-01')).toBe(18200)
  })

  it('ลบการเปลี่ยน กลับไปใช้ค่าก่อนหน้า', () => {
    const p = removeSalaryChange(raised, '2026-12-21')
    expect(salaryForDate(p, '2027-03-01')).toBe(18000)
  })

  it('ประวัติเรียงล่าสุดก่อน', () => {
    expect(salaryHistory(raised)).toEqual([
      { from: '2026-12-21', salary: 19000 },
      { from: null, salary: 18000 },
    ])
  })

  it('ข้อมูลเก่าที่ไม่มี salaryChanges ยังใช้ได้', () => {
    expect(salaryForDate({ salary: 15000, cutoffDay: null, payday: null }, '2026-12-14')).toBe(15000)
  })
})

describe('รอบที่เลือกได้', () => {
  it('รอบหน้า รอบนี้ แล้วย้อนหลัง 12 รอบ', () => {
    const cs = selectableCycles('2026-12-14', 20)
    expect(cs).toHaveLength(14)
    expect(cs[0]).toMatchObject({ start: '2026-12-21', end: '2027-01-20' })
    expect(cs[1]).toMatchObject({ start: '2026-11-21', end: '2026-12-20' })
    expect(cs[2]).toMatchObject({ start: '2026-10-21', end: '2026-11-20' })
  })
})

describe('สรุปรอบใช้เงินเดือนของรอบนั้น', () => {
  const ot: OtEntry[] = [
    { workDate: '2026-12-10', status: 'work', hours15: 10, hours1: 0, hours3: 0, note: '' },
    { workDate: '2027-01-10', status: 'work', hours15: 10, hours1: 0, hours3: 0, note: '' },
  ]
  it('รอบ ธ.ค. ยังเป็น 18,000 / รอบ ม.ค. เป็น 19,000', () => {
    const dec = summarizeCycle(raised, [], ot, cycleFor('2026-12-10', 20))
    const jan = summarizeCycle(raised, [], ot, cycleFor('2027-01-10', 20))
    expect(dec).toMatchObject({ salary: 18000, total: 18000 + 1125 })
    expect(jan).toMatchObject({ salary: 19000, total: 19000 + 1187.5 })
  })
})

describe('เปลี่ยนแบบการจ่าย', () => {
  it('ใช้ค่าใหม่ทุกรอบและล้างประวัติ (ตัวเลขเก่าเป็นคนละหน่วย)', () => {
    const raised = setSalary(base, 19000, '2026-12-21')
    const daily = setPayType(raised, 'daily', 400)
    expect(daily).toMatchObject({ payType: 'daily', salary: 400, salaryChanges: [] })
    expect(hourlyRateForDate(daily, '2026-01-10')).toBe(50)
    expect(hourlyRateForDate(base, '2026-01-10')).toBe(75)
  })
})

describe('ยังไม่ใส่เงินเดือน', () => {
  const none = removeWage({ ...raised, deductions: [{ from: '2026-11-21', sso: 'auto', fund: null, others: [] }] })
  it('ลบแล้วไม่เหลือเรื่องเงินเลย แต่รอบงานยังอยู่', () => {
    expect(hasWage(raised)).toBe(true)
    expect(hasWage(none)).toBe(false)
    expect(none).toMatchObject({ salary: 0, salaryChanges: [], deductions: [], cutoffDay: 20, payday: 5 })
    const s = summarizeCycle(none, [], [], cycleFor('2026-12-25', 20))
    expect([s.total, s.net, s.deducted]).toEqual([0, 0, 0])
  })
  it('เก็บแล้วอ่านกลับยังเป็นยังไม่ใส่ และส่งไปล้างรายการหักในระบบด้วย', () => {
    const row = profileToRow('u', none)
    expect(row).toMatchObject({ salary: 0, salary_changes: [], deductions: [] })
    expect(hasWage(profileFromRow({ ...row, salary: '0.00' }))).toBe(false)
  })
  it('ใส่ทีหลัง: คิดเงินจากชั่วโมงที่ลงไว้ก่อนแล้วทุกรอบ', () => {
    const back = setPayType(none, 'monthly', 24000)
    const ot: OtEntry = { workDate: '2026-10-05', status: 'work', hours15: 2, hours1: 0, hours3: 0, note: '' }
    expect(summarizeCycle(back, [], [ot], cycleFor('2026-10-05', 20)).ot.total).toBe(300)
  })
  it('ตั้งเงินเดือนไว้ล่วงหน้ารอบหน้า นับว่าใส่แล้ว', () => {
    expect(hasWage({ salary: 0, salaryChanges: [{ from: '2026-12-21', salary: 19000 }] })).toBe(true)
  })
})
