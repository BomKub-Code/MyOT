import { describe, expect, it } from 'vitest'
import { profileFromRow, profileToRow } from '../data/mappers'
import { dayCell } from './calendar'
import { firstRecordDate, profileCycleFor, summarizeCycle } from './pay'
import type { OtEntry, Profile } from './types'

const entry = (workDate: string, p: Partial<OtEntry> = {}): OtEntry => ({ workDate, status: 'work', hours15: 0, hours1: 0, hours3: 0, note: '', ...p })
const daily: Profile = { startedOn: '2026-12-14', payType: 'daily', salary: 800, cutoffDay: null, payday: 10 }

describe('วันแรกที่ลงข้อมูลได้', () => {
  it('ตัดสิ้นเดือน = วันที่ 1 ของเดือนที่เริ่มใช้', () => expect(firstRecordDate(daily)).toBe('2026-12-01'))
  it('ตัดวันที่ 20 = วันเริ่มรอบที่เริ่มใช้', () => expect(firstRecordDate({ ...daily, cutoffDay: 20 })).toBe('2026-11-21'))
  it('เลื่อนวันตัดมาก่อนวันที่เริ่มใช้ รอบแรกยังไม่หาย', () => {
    expect(firstRecordDate({ ...daily, cutoffDay: 20, cutoffOverrides: { '2026-12': '2026-12-13' } })).toBe('2026-11-21')
  })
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
