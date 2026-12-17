import { describe, expect, it } from 'vitest'
import { cutoffRole, cutoffsAround, cycleOf, isPaydayOn, paydayFor, paydayRole, paydaysAround, setCutoffOverride, setPaydayOverride, unpaidCycle, type PaydayRule } from './pay'

const c = (year: number, month: number) => ({ year, month })
const fifth = { cutoffDay: 20, payday: 5 }
// เงินออกทุกวันที่ 5 แต่รอบ ธ.ค. ออก 29 ธ.ค.
const moved: PaydayRule = setPaydayOverride(fifth, c(2026, 12), '2026-12-29')

describe('เลื่อนวันเงินออกเฉพาะรอบ', () => {
  it('เปลี่ยนเฉพาะรอบนั้น', () => {
    expect([11, 12].map((m) => paydayFor(c(2026, m), moved))).toEqual(['2026-12-05', '2026-12-29'])
    expect(paydayFor(c(2027, 1), moved)).toBe('2027-02-05')
  })
  it('กลับไปใช้วันปกติ / เลือกวันปกติ = ลบการเลื่อน', () => {
    expect(setPaydayOverride(moved, c(2026, 12), null).paydayOverrides).toEqual({})
    expect(setPaydayOverride(moved, c(2026, 12), '2027-01-05').paydayOverrides).toEqual({})
  })
  it('เปลี่ยนวันประจำไปไกล ค่าที่เคยเลื่อนไม่ถูกใช้', () => expect(paydayFor(c(2026, 12), { ...moved, payday: 15 })).toBe('2027-01-15'))
  it('วันเงินออกจริงคือวันที่เลื่อนแล้ว', () => expect(['2026-12-29', '2027-01-05'].map((d) => isPaydayOn(moved, d))).toEqual([true, false]))
})

describe('แตะวันในปฏิทิน', () => {
  it('วันใกล้วันเงินออก ตั้งแทนได้ และรู้ว่าเป็นรอบไหน', () => {
    expect(paydayRole(fifth, '2026-12-29')).toEqual({ cycle: c(2026, 12), normal: '2027-01-05', current: '2027-01-05', isIt: false })
    expect(paydayRole(fifth, '2026-12-04')).toMatchObject({ cycle: c(2026, 11), isIt: false })
    expect(paydayRole(moved, '2026-12-29')).toMatchObject({ cycle: c(2026, 12), normal: '2027-01-05', isIt: true })
    expect(paydayRole(moved, '2027-01-05')).toMatchObject({ current: '2026-12-29', isIt: false })
  })
  it('ห่างเกิน 10 วันไม่ขึ้น', () => {
    expect(['2026-12-15', '2026-12-16', '2026-12-25', '2026-12-26'].map((d) => paydayRole(fifth, d) !== null)).toEqual([true, false, false, true])
  })
  it('วันตัดรอบ: ห่างได้ 7 วัน', () => {
    expect(['2026-12-12', '2026-12-13', '2026-12-27', '2026-12-28'].map((d) => cutoffRole(fifth, d) !== null)).toEqual([false, true, true, false])
    const p = setCutoffOverride({ ...fifth, salary: 18000 }, 2026, 12, '2026-12-18')
    expect(cutoffRole(p, '2026-12-18')).toMatchObject({ normal: '2026-12-20', isIt: true })
    expect(cutoffRole(p, '2026-12-20')).toMatchObject({ current: '2026-12-18', isIt: false })
  })
  it('ตัดสิ้นเดือน แตะต้นเดือนถัดไป = รอบเดือนก่อน', () => expect(cutoffRole({ cutoffDay: null }, '2027-01-02')).toMatchObject({ cycle: c(2026, 12), normal: '2026-12-31' }))
  it('ปฏิทินเห็นวันตัดรอบที่เลื่อนข้ามเดือนและวันตัดของเดือนนั้นเอง', () => {
    const p = { cutoffDay: 28, cutoffOverrides: { '2026-12': '2027-01-02' } }
    expect(cutoffsAround(p, 2027, 1)).toEqual(expect.arrayContaining(['2027-01-02', '2027-01-28']))
    expect(paydaysAround(moved, 2026, 12)).toEqual(expect.arrayContaining(['2026-12-05', '2026-12-29']))
  })
})

describe('วันที่ 29–30 และเดือนสั้น', () => {
  it('ก.พ. ใช้วันสุดท้าย และแต่ละรอบได้คนละเดือน', () => {
    const p = { cutoffDay: null, payday: 30 }
    expect([1, 2, 3].map((m) => paydayFor(c(2027, m), p))).toEqual(['2027-02-28', '2027-03-30', '2027-04-30'])
    expect(paydayFor(c(2027, 2), { cutoffDay: 28, payday: 30 })).toBe('2027-02-28')
  })
  it('เลื่อนวันตัดรอบเลยวันเงินออก เงินไม่กระโดดไปอีกเดือน', () => {
    const cycle = cycleOf(2026, 12, 20, { '2026-12': '2026-12-26' })
    expect(paydayFor(cycle, { cutoffDay: 20, payday: 25 })).toBe('2026-12-25')
  })
})

describe('รอบที่รอเงินเข้า', () => {
  const at = (p: PaydayRule, d: string) => unpaidCycle(p, d)?.end ?? null
  it('ตัดรอบแล้วเงินยังไม่ออก = ยังเป็นรอบเดิมจนถึงวันเงินออก', () => {
    expect(['2026-12-20', '2026-12-21', '2027-01-05', '2027-01-06'].map((d) => at(fifth, d))).toEqual([null, '2026-12-20', '2026-12-20', null])
  })
  it('ใช้วันเงินออกที่เลื่อนแล้ว', () => expect(['2026-12-29', '2026-12-30'].map((d) => at(moved, d))).toEqual(['2026-12-20', null]))
  it('จ่ายวันสิ้นรอบ = ไม่มีรอบค้าง', () => expect(at({ cutoffDay: null, payday: null }, '2027-01-01')).toBeNull())
})
