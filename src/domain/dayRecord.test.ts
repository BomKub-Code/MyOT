import { describe, expect, it } from 'vitest'
import { dayTotal, draftOf, emptyDraft, entryFrom, kindOf, rateChoices, type RecordKind } from './dayRecord'
import type { IncomeItem, OtEntry } from './types'

const D = '2026-12-13'
const e = (p: Partial<OtEntry>): OtEntry => ({ workDate: D, status: 'work', hours1: 0, hours15: 0, hours2: 0, hours3: 0, note: '', ...p })
const shift: IncomeItem[] = [{ id: 's', name: 'ค่ากะ', amount: 100, perDay: true, sortOrder: 0 }]
const monthly = { payType: 'monthly' as const, wage: 18000 }
const daily = { payType: 'daily' as const, wage: 400 }

describe('แผ่นลงบันทึก', () => {
  it('ทุกแบบบันทึกแล้วเปิดกลับมาได้แบบเดิม ทั้งรายเดือนและรายวัน', () => {
    for (const payType of ['monthly', 'daily'] as const)
      for (const kind of ['ot', 'work', 'holiday', 'off', 'paidLeave', 'unpaidLeave'] as RecordKind[]) {
        const draft = { ...emptyDraft(kind === 'holiday' ? 'holiday' : 'ot', payType), base: 2, extra: 1 }
        const saved = entryFrom(D, kind, draft, 'จดไว้')
        expect(kindOf(saved, payType)).toBe(kind)
        expect(saved.note).toBe('จดไว้')
        if (kind === 'holiday') expect(draftOf(saved, payType)).toEqual(draft)
        if (kind === 'ot') expect(draftOf(saved, payType)).toMatchObject({ base: 2, baseRate: 'hours15' })
      }
  })
  it('วันหยุด 8 ชม. ต่ออีก 2 ชม. ได้สองเรท (ตรงกับแบบร่าง)', () => {
    const m = entryFrom(D, 'holiday', { ...emptyDraft('holiday'), extra: 2 })
    expect(m).toMatchObject({ status: 'off', hours1: 8, hours3: 2 })
    expect(dayTotal(m, monthly, shift)).toBe(600 + 450 + 100)
    const d = entryFrom(D, 'holiday', { ...emptyDraft('holiday', 'daily'), extra: 2 })
    expect(d).toMatchObject({ status: 'off', hours2: 8, hours3: 2 })
    expect(dayTotal(d, daily, shift)).toBe(800 + 300 + 100)
  })
  it('เลือกเรทเดียวกันทั้งสองช่อง ชั่วโมงรวมกัน ไม่หาย', () => {
    expect(entryFrom(D, 'holiday', { base: 8, baseRate: 'hours3', extra: 2, extraRate: 'hours3' }).hours3).toBe(10)
  })
  it('รายวัน วันทำงานปกติ = ค่าแรง + OT และเลือก 2 เท่าไม่ได้', () => {
    expect(dayTotal(entryFrom(D, 'ot', { ...emptyDraft('ot'), base: 2 }), daily, shift)).toBe(400 + 150 + 100)
    expect(rateChoices('ot', 'daily')).not.toContain('hours2')
  })
  it('วันลา', () => {
    const paid = entryFrom(D, 'paidLeave', emptyDraft('ot'))
    const unpaid = entryFrom(D, 'unpaidLeave', emptyDraft('ot'))
    expect([dayTotal(paid, daily, shift), dayTotal(unpaid, daily, shift)]).toEqual([400, 0])
    expect([dayTotal(paid, monthly, shift), dayTotal(unpaid, monthly, shift)]).toEqual([0, -600])
  })
  it('บันทึกที่มีหลายเรทเกินแผ่นนี้ ต้องเปิดแบบละเอียด ไม่ทำชั่วโมงหาย', () => {
    expect(draftOf(e({ hours15: 2, hours1: 1 }))).toBeNull()
    expect(draftOf(e({ status: 'off', hours1: 8, hours15: 1, hours3: 2 }))).toBeNull()
    expect(draftOf(e({ status: 'off', hours1: 10 }))).toBeNull()
  })
})
