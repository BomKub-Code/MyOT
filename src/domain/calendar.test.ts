import { describe, expect, it } from 'vitest'
import { dayCell, daysText, monthGrid, parseYearMonth, shiftMonth } from './calendar'
import type { OtEntry } from './types'

const ctx = { today: '2026-12-18', cutoffDates: new Set(['2026-12-20']), paydays: new Set(['2026-12-31']) }
const e = (h: Partial<OtEntry>): OtEntry => ({ workDate: '2026-12-09', status: 'work', hours15: 0, hours1: 0, hours3: 0, note: '', ...h })

describe('monthGrid', () => {
  it('ธ.ค. 2569 เริ่มวันอังคาร: เว้น 2 ช่อง แล้วมี 31 วัน', () => {
    const g = monthGrid(2026, 12)
    expect(g.slice(0, 3)).toEqual([null, null, '2026-12-01'])
    expect(g.filter(Boolean)).toHaveLength(31)
  })
})

describe('shiftMonth / parseYearMonth', () => {
  it('ธ.ค. + 1 = ม.ค. ปีถัดไป', () => expect(shiftMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 }))
  it('ม.ค. - 1 = ธ.ค. ปีก่อน', () => expect(shiftMonth(2027, 1, -1)).toEqual({ year: 2026, month: 12 }))
  it('อ่าน "2026-12"', () => expect(parseYearMonth('2026-12')).toEqual({ year: 2026, month: 12 }))
  it('ค่าผิดได้ null', () => expect(parseYearMonth('2026-13')).toBeNull())
})

describe('dayCell', () => {
  it('ช่องเข้มขึ้นตามชั่วโมง รวมทุกเรท', () => {
    expect(dayCell('2026-12-09', e({}), ctx)).toMatchObject({ kind: 'recorded', heat: 0, tag: null })
    expect(dayCell('2026-12-09', e({ hours15: 2 }), ctx)).toMatchObject({ heat: 1, tag: '2 ชม.' })
    expect(dayCell('2026-12-09', e({ hours15: 2.5 }), ctx)).toMatchObject({ heat: 2, tag: '2:30' })
    expect(dayCell('2026-12-12', e({ status: 'off', hours1: 8, hours3: 3 }), ctx)).toMatchObject({ heat: 3, tag: '11 ชม.' })
  })
  it('ลงว่าหยุด และวันนี้ที่ยังไม่ลง มีป้าย', () => {
    expect(dayCell('2026-12-09', e({ status: 'off' }), ctx).tag).toBe('หยุด')
    expect(dayCell('2026-12-18', undefined, ctx).tag).toBe('วันนี้')
  })
  it('วันลาเป็นสีเทาและมีป้าย ลา แม้เป็นวันตัดรอบ', () => {
    const c = dayCell('2026-12-20', e({ status: 'leave' }), { ...ctx, today: '2026-12-20' })
    expect([c.kind, c.tag]).toEqual(['leave', 'ลา'])
  })
  it('วันหยุดปกติที่ไม่ได้ลง และวันก่อนเริ่มใช้แอป = ไม่ต้องลง (ตรงกับหน้าหลัก)', () => {
    expect(dayCell('2026-12-13', undefined, ctx).kind).toBe('rest') // อาทิตย์
    expect(dayCell('2026-12-12', undefined, ctx).kind).toBe('rest') // เสาร์
    expect(dayCell('2026-12-12', undefined, { ...ctx, workWeek: 'mon-sat' }).kind).toBe('todo')
    expect(dayCell('2026-12-10', undefined, { ...ctx, startedOn: '2026-12-14' }).kind).toBe('rest')
    expect(dayCell('2026-12-13', e({ hours1: 8 }), ctx).kind).toBe('recorded')
  })
  it('วันที่ผ่านมาแล้วแต่ยังไม่บันทึก = todo', () => expect(dayCell('2026-12-15', undefined, ctx).kind).toBe('todo'))
  it('วันข้างหน้า = future และมีป้ายตัดรอบ/เงินเข้า', () => {
    expect([dayCell('2026-12-20', undefined, ctx).kind, dayCell('2026-12-20', undefined, ctx).tag]).toEqual(['future', 'ตัดรอบ'])
    expect(dayCell('2026-12-31', undefined, ctx).tag).toBe('เงินเข้า')
  })
  it('วันนี้ถูกทำเครื่องหมาย', () => expect(dayCell('2026-12-18', undefined, ctx).isToday).toBe(true))
})

describe('daysText', () => {
  it('วันติดกันเป็นช่วง เดือนเดียวกันเขียนชื่อเดือนครั้งเดียว', () => {
    expect(daysText(['2026-12-18', '2026-12-16', '2026-12-17', '2026-12-21'])).toBe('16–18, 21 ธ.ค.')
    expect(daysText(['2026-12-31', '2027-01-01', '2027-01-04'])).toBe('31 ธ.ค., 1, 4 ม.ค.')
    expect(daysText([])).toBe('')
  })
  it('กระจายหลายช่วง บอกแค่ต้นกับท้าย', () => {
    expect(daysText(['01', '03', '05', '07', '09', '11'].map((d) => `2026-12-${d}`))).toBe('1 ธ.ค. ถึง 11 ธ.ค.')
  })
})
