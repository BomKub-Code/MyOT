import { describe, expect, it } from 'vitest'
import { actualPayOf, isPaidOut, lineDiff, parseSlipHours, payDiff, setActualPay, slipLines } from './actualPay'
import { summarizeCycle, type PayCycle } from './pay'
import type { OtEntry, Profile } from './types'

const cycle: PayCycle = { year: 2026, month: 11, start: '2026-11-01', end: '2026-11-30' }
const profile: Profile = { salary: 18000, cutoffDay: null, payday: null }

describe('isPaidOut', () => {
  it('ยังไม่ถึงวันเงินออก', () => expect(isPaidOut({}, cycle, '2026-12-05', '2026-12-04')).toBe(false))
  it('ถึงวันเงินออก', () => expect(isPaidOut({}, cycle, '2026-12-05', '2026-12-05')).toBe(true))
  it('รอบก่อนเริ่มใช้แอปไม่ถาม', () => expect(isPaidOut({ startedOn: '2026-12-01' }, cycle, '2026-11-30', '2026-12-24')).toBe(false))
})

describe('setActualPay', () => {
  it('เก็บตามเดือนของรอบ และไม่แตะเดือนอื่น', () => {
    const p = setActualPay({ actualPay: { '2026-10': { total: 100 } } }, cycle, { total: 18500, lines: { hours15: 20 } })
    expect(p.actualPay).toEqual({ '2026-10': { total: 100 }, '2026-11': { total: 18500, lines: { hours15: 20 } } })
    expect(actualPayOf(p, cycle)?.total).toBe(18500)
  })
  it('ลบแล้วเหลือ {} ไม่ใช่ undefined', () => {
    const p = setActualPay({ actualPay: { '2026-11': { total: 1 } } }, cycle, null)
    expect(p.actualPay).toEqual({})
    expect(actualPayOf(p, cycle)).toBeNull()
  })
})

describe('payDiff', () => {
  it.each([
    [18500, 18500.6, 0],
    [18000, 18230, -230],
    [18230.5, 18000, 230.5],
  ])('%d เทียบ %d', (actual, estimate, diff) => expect(payDiff(actual, estimate)).toBe(diff))
})

describe('slipLines', () => {
  const entry: OtEntry = { workDate: '2026-11-02', status: 'work', hours1: 0, hours15: 22, hours3: 0, note: '' }
  const withDeduct: Profile = { ...profile, deductions: [{ from: '2026-01-01', sso: 750, fund: null, others: [] }] }
  const s = summarizeCycle(withDeduct, [{ id: 'a', name: 'เบี้ยขยัน', amount: 500, perDay: false, sortOrder: 0 }], [entry], cycle)
  const lines = slipLines(s)
  const line = (id: string) => lines.find((l) => l.id === id)!

  it('รวมทุกบรรทัดแล้วเท่ากับยอดสุทธิ', () => expect(lines.reduce((a, l) => a + l.amount, 0)).toBeCloseTo(s.net))
  it('มีครบทุกเรทแม้ไม่มีชั่วโมง', () => expect(lines.filter((l) => l.unit === 'hours').map((l) => l.id)).toEqual(['hours1', 'hours15', 'hours2', 'hours3']))
  it('OT ขาด 2 ชม. = 225 บาท', () => expect(lineDiff(line('hours15'), 20)).toBe(-225))
  it('OT ที่แอปไม่มีแต่สลิปมี', () => expect(lineDiff(line('hours3'), 1)).toBe(225))
  it('รายได้อื่นน้อยกว่า', () => expect(lineDiff(line('item:a'), 400)).toBe(-100))
  it('หักมากกว่า = ได้น้อยลง', () => {
    const d = lines.find((l) => l.id.startsWith('deduct:'))!
    expect(lineDiff(d, 800)).toBe(-50)
  })
})

describe('parseSlipHours', () => {
  it.each([
    ['20', 20],
    ['20.5', 20.5],
    ['20:30', 20.5],
    ['abc', null],
    ['2:75', null],
  ])('%s', (input, out) => expect(parseSlipHours(input)).toBe(out))
})
