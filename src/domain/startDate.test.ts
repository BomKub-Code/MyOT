import { describe, expect, it } from 'vitest'
import { profileFromRow, profileToRow } from '../data/mappers'
import { dayCell } from './calendar'
import { firstRecordDate, lastRecordDate, profileCycleFor, summarizeCycle, weeklyOt } from './pay'
import { plannedOf } from './dayRecord'
import type { OtEntry, Profile } from './types'

const entry = (workDate: string, p: Partial<OtEntry> = {}): OtEntry => ({ workDate, status: 'work', hours15: 0, hours1: 0, hours3: 0, note: '', ...p })
const daily: Profile = { startedOn: '2026-12-14', payType: 'daily', salary: 800, cutoffDay: null, payday: 10 }

describe('วันแรกที่ลงข้อมูลได้', () => {
  it('ตัดสิ้นเดือน = วันเริ่มรอบเมื่อ 12 เดือนก่อนวันที่เริ่มใช้', () => expect(firstRecordDate(daily)).toBe('2025-12-01'))
  it('ตัดวันที่ 20 = วันเริ่มรอบเมื่อ 12 เดือนก่อน', () => expect(firstRecordDate({ ...daily, cutoffDay: 20 })).toBe('2025-11-21'))
  it('เลื่อนวันตัดของรอบนั้น วันที่เคยลงได้ไม่หาย', () => {
    expect(firstRecordDate({ ...daily, cutoffDay: 20, cutoffOverrides: { '2025-12': '2025-12-13' } })).toBe('2025-11-21')
  })
  it('เริ่มใช้ 29 ก.พ. ปีอธิกสุรทิน ไม่พัง', () => expect(firstRecordDate({ ...daily, startedOn: '2028-02-29' })).toBe('2027-02-01'))
  it('ไม่รู้วันที่เริ่มใช้ = ไม่จำกัด', () => expect(firstRecordDate({ ...daily, startedOn: undefined })).toBeNull())
})

describe('รายวัน: นับค่าแรงให้ตั้งแต่วันที่เริ่มใช้แอป', () => {
  const sum = (entries: OtEntry[], date = '2026-12-17', today = '2026-12-17') =>
    summarizeCycle(daily, [], entries, profileCycleFor(daily, date), today)

  it('รอบแรก วันนี้ พฤ. 17: นับ จ. 14 – พ. 16 ธ.ค. = 3 วัน ไม่นับ 1–13 ธ.ค.', () => {
    expect(sum([])).toMatchObject({ assumedDays: 3, paidDays: 3, salary: 2400 })
  })
  it('วันก่อนเริ่มใช้ที่บันทึกเองยังได้ค่าแรง', () => {
    expect(sum([entry('2026-12-02')])).toMatchObject({ assumedDays: 3, paidDays: 4, salary: 3200 })
  })
  it('รอบถัดไปนับเต็มรอบ', () => {
    expect(sum([], '2027-01-05', '2027-01-31').assumedDays).toBe(21) // ม.ค. 2570 จ.–ศ. 21 วัน
  })
  it('รอบก่อนเริ่มใช้ไม่นับให้เลย', () => expect(sum([], '2026-11-10').assumedDays).toBe(0))
  it('รายเดือนยังได้เงินเดือนเต็ม', () => {
    const p: Profile = { ...daily, payType: 'monthly', salary: 18000 }
    expect(summarizeCycle(p, [], [], profileCycleFor(p, '2026-12-16'), '2026-12-16').salary).toBe(18000)
  })
})

describe('ปฏิทิน: วันก่อนรอบแรก', () => {
  const ctx = { today: '2026-12-16', cutoffDates: new Set<string>(), paydays: new Set<string>(), recordFrom: '2026-12-01' }
  it('ไม่มีบันทึก = ลงข้อมูลไม่ได้ / มีบันทึกเก่าแล้ว = ยังเปิดได้', () => {
    expect(dayCell('2026-11-30', undefined, ctx).kind).toBe('before')
    expect(dayCell('2026-11-30', entry('2026-11-30'), ctx).kind).toBe('recorded')
    expect(dayCell('2026-12-01', undefined, ctx).kind).toBe('todo')
  })
})

describe('วันที่เริ่มใช้จากฐานข้อมูล', () => {
  it('อ่านจาก created_at และไม่ส่งกลับตอนบันทึก', () => {
    const p = profileFromRow({ user_id: 'u', created_at: '2026-12-14T05:00:00+00:00', salary: 800, cutoff_day: null, payday: 10 })
    expect(p.startedOn).toBe('2026-12-14')
    expect(profileToRow('u', p)).not.toHaveProperty('created_at')
  })
})

describe('ลงล่วงหน้า', () => {
  const monthly: Profile = { ...daily, payType: 'monthly', salary: 18000, cutoffDay: 20 }
  const items = [{ id: 'i', name: 'ค่ากะ', amount: 100, perDay: true, sortOrder: 0 }]
  const list = [entry('2026-12-15', { hours15: 2 }), entry('2026-12-17', { hours15: 2 }), entry('2026-12-18', { hours15: 1 })]
  const cycle = profileCycleFor(monthly, '2026-12-16')
  const sum = (today: string, p = monthly) => summarizeCycle(p, items, list, cycle, today)

  it('ลงได้ถึงสิ้นรอบหน้า', () => {
    expect(lastRecordDate(monthly, '2026-12-16')).toBe('2027-01-20')
    expect(lastRecordDate(monthly, '2026-12-21')).toBe('2027-02-20')
    expect(lastRecordDate(daily, '2026-12-16')).toBe('2027-01-31')
  })
  it('ยังไม่ถึงวัน: ไม่นับเงิน ชั่วโมง หรือวันทำงาน · ถึงวันแล้วนับเอง', () => {
    expect(sum('2026-12-16')).toMatchObject({ workedDays: 1, hours: { hours15: 2 }, total: 18000 + 100 + 225 })
    expect(sum('2026-12-17')).toMatchObject({ workedDays: 2, hours: { hours15: 4 }, total: 18000 + 200 + 450 })
    expect(weeklyOt(cycle, list, '2026-12-16').map((w) => w.hours)).toEqual([0, 0, 0, 2, null])
  })
  it('รายวัน: ค่าแรงของวันที่ยังไม่ถึงไม่ขึ้นในยอด', () => {
    const p: Profile = { ...daily, salary: 400, cutoffDay: 20, startedOn: '2026-12-15' }
    expect(sum('2026-12-16', p)).toMatchObject({ paidDays: 1, salary: 400 })
  })
  it('บอกยอดที่ลงล่วงหน้าแยกไว้ และรวมกันแล้วเท่ากับตอนถึงวันจริง', () => {
    const plan = plannedOf(list, '2026-12-16', { payType: 'monthly', wage: 18000 }, items)
    expect(plan).toEqual({ days: 2, hours: 3, amount: 225 + 112.5 + 200 })
    expect(sum('2026-12-16').total + plan!.amount).toBe(sum('2026-12-20').total)
    expect(plannedOf(list, '2026-12-18', { payType: 'monthly', wage: 18000 }, items)).toBeNull()
  })
  it('ยอดถ้าทำตามที่ลงไว้ = ยอดจริงเมื่อถึงวันนั้น รวมรายการหัก · รายวันไม่เดาวันที่ยังไม่ถึงให้', () => {
    const ded = [{ from: '2026-11-21', sso: 'auto' as const, fund: null, others: [] }]
    const m = { ...monthly, deductions: ded }
    expect(summarizeCycle(m, items, list, cycle, '2026-12-16', true).net).toBe(summarizeCycle(m, items, list, cycle, '2026-12-18').net)
    const d: Profile = { ...daily, salary: 400, cutoffDay: 20, startedOn: '2026-12-15', deductions: ded }
    const plan = summarizeCycle(d, [], list, cycle, '2026-12-16', true)
    expect(plan).toMatchObject({ paidDays: 3, assumedDays: 0, total: 1200 + 5 * 75, deducted: 60 })
  })
  it('ปฏิทิน: วันข้างหน้าลงได้ถึงวันที่กำหนด วันที่ลงไว้แยกจากวันที่ทำแล้ว', () => {
    const ctx = { today: '2026-12-16', cutoffDates: new Set<string>(), paydays: new Set<string>(), recordTo: '2027-01-20' }
    expect(dayCell('2027-01-20', undefined, ctx).kind).toBe('ahead')
    expect(dayCell('2027-01-21', undefined, ctx).kind).toBe('future')
    expect(dayCell('2026-12-17', list[1], ctx)).toMatchObject({ kind: 'planned', tag: '2 ชม.', heat: 0, label: '17 OT 2 ชม. ลงล่วงหน้า' })
    expect(dayCell('2026-12-17', list[1], { ...ctx, today: '2026-12-17' })).toMatchObject({ kind: 'recorded', heat: 1 })
  })
})
