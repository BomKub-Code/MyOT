import { describe, expect, it } from 'vitest'
import { autoSso, deductionsForCycle, NO_DEDUCTIONS, parseDeductions, setDeductions, ssoMax } from './deductions'
import { cycleOf, summarizeCycle } from './pay'
import type { Deductions, OtEntry, Profile } from './types'

const monthly: Profile = { salary: 18000, cutoffDay: 20, payday: 25 }
const nov = cycleOf(2026, 11, 20)
const dec = cycleOf(2026, 12, 20)
const jan = cycleOf(2027, 1, 20)
const day = (workDate: string, x: Partial<OtEntry> = {}): OtEntry => ({ workDate, status: 'work', hours15: 0, hours1: 0, hours3: 0, note: '', ...x })
const D = (x: Partial<Deductions>): Deductions => ({ ...NO_DEDUCTIONS, ...x })

describe('ประกันสังคม', () => {
  it('5% ของค่าจ้าง ไม่เกินเพดานของปี ปัดเป็นบาท', () => {
    expect(autoSso(12000, 2026)).toBe(600)
    expect(autoSso(17500, 2026)).toBe(875)
    expect(autoSso(40000, 2026)).toBe(875)
    expect(autoSso(16990, 2026)).toBe(850) // 849.50 ปัดขึ้น
    expect(autoSso(0, 2026)).toBe(0)
    expect([2025, 2026, 2028, 2029, 2032].map(ssoMax)).toEqual([750, 875, 875, 1000, 1150])
  })
})

describe('สรุปรอบที่มีรายการหัก', () => {
  it('ไม่เคยตั้ง: เงินเข้าเท่ายอดเดิม', () => {
    const s = summarizeCycle(monthly, [], [], dec)
    expect(s).toMatchObject({ total: 18000, deducted: 0, net: 18000, deductions: [] })
  })
  it('รายเดือน: ประกันสังคม + กองทุน + อื่น ๆ ไม่คิดจาก OT', () => {
    const p = setDeductions(monthly, D({ sso: 'auto', fund: { unit: 'percent', value: 3 }, others: [{ name: 'กยศ.', amount: 700 }] }), dec.start)
    const s = summarizeCycle(p, [], [day('2026-12-01', { hours15: 4 })], dec)
    expect(s.total).toBe(18450)
    expect(s.deductions).toEqual([{ name: 'ประกันสังคม', amount: 875 }, { name: 'กองทุนสำรองเลี้ยงชีพ 3%', amount: 540 }, { name: 'กยศ.', amount: 700 }])
    expect(s.net).toBe(18450 - 2115)
  })
  it('ลาไม่ได้เงินทำให้ฐานลดลง', () => {
    const p = setDeductions({ ...monthly, salary: 15000 }, D({ sso: 'auto' }), dec.start)
    expect(summarizeCycle(p, [], [day('2026-12-01', { status: 'leave', leavePaid: false })], dec).deducted).toBe(725) // 5% ของ 14,500
  })
  it('รายวัน: คิดจากค่าแรงของรอบถึงตอนนี้ และไม่ติดลบ', () => {
    const p = setDeductions({ ...monthly, payType: 'daily', salary: 400 }, D({ sso: 'auto', others: [{ name: 'ค่าหอ', amount: 500 }] }), dec.start)
    const two = summarizeCycle(p, [], [day('2026-12-01'), day('2026-12-02')], dec)
    expect(two).toMatchObject({ total: 800, deducted: 540, net: 260 })
    expect(summarizeCycle(p, [], [], dec)).toMatchObject({ total: 0, deducted: 500, net: 0 })
  })
})

describe('มีผลตั้งแต่รอบที่ตั้ง', () => {
  const a = D({ sso: 'auto' })
  const b = D({ sso: 800 })
  it('รอบก่อนหน้าไม่ถูกหัก รอบหลังจากนั้นหักต่อ', () => {
    const p = setDeductions(monthly, a, dec.start)
    expect(deductionsForCycle(p, nov)).toEqual(NO_DEDUCTIONS)
    expect(deductionsForCycle(p, dec)).toEqual(a)
    expect(deductionsForCycle(p, jan)).toEqual(a)
  })
  it('แก้ในรอบถัดมา รอบเดิมยังใช้ของเดิม · แก้ซ้ำในรอบเดียวกันทับกัน', () => {
    const p = setDeductions(setDeductions(setDeductions(monthly, a, dec.start), D({ sso: 700 }), jan.start), b, jan.start)
    expect(p.deductions).toHaveLength(2)
    expect(deductionsForCycle(p, dec)).toEqual(a)
    expect(deductionsForCycle(p, jan)).toEqual(b)
  })
  it('ปิดทั้งหมด: รอบเดียวกับที่ตั้ง = เหมือนไม่เคยตั้ง · รอบถัดมา = หยุดหักแต่รอบเก่ายังอยู่', () => {
    const p = setDeductions(monthly, a, dec.start)
    expect(setDeductions(p, NO_DEDUCTIONS, dec.start).deductions).toEqual([])
    const off = setDeductions(p, NO_DEDUCTIONS, jan.start)
    expect(deductionsForCycle(off, dec)).toEqual(a)
    expect(deductionsForCycle(off, jan)).toEqual(NO_DEDUCTIONS)
  })
})

describe('อ่านจากฐานข้อมูล', () => {
  it('ไปแล้วกลับได้ค่าเดิม แม้ jsonb สลับลำดับช่อง', () => {
    const p = setDeductions(monthly, D({ sso: 850, fund: { unit: 'baht', value: 500 }, others: [{ name: 'ค่าชุด', amount: 100 }] }), dec.start)
    const raw = p.deductions!.map(({ from, sso, fund, others }) => ({ fund: { value: fund!.value, unit: fund!.unit }, others, sso, from }))
    expect(parseDeductions(raw)).toEqual(p.deductions)
    expect(setDeductions({ ...p, deductions: parseDeductions(raw) }, deductionsForCycle(p, dec), jan.start).deductions).toHaveLength(1)
  })
  it('ข้อมูลเสียไม่ทำให้พัง', () => {
    expect(parseDeductions(null)).toEqual([])
    expect(parseDeductions([null, 3, { sso: 'auto' }, { from: '2026-11-21', sso: -5, fund: {}, others: [null, { name: 'x' }] }])).toEqual([{ from: '2026-11-21', ...NO_DEDUCTIONS }])
  })
})
