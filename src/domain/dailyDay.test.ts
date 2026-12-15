import { describe, expect, it } from 'vitest'
import { dailyHiddenCount, dailyHours, dailyModeOf, dailyRates, statusOfDailyMode } from './dailyDay'
import { cycleFor, summarizeCycle } from './pay'
import type { OtEntry } from './types'

const e = (p: Partial<OtEntry>): OtEntry => ({ workDate: '2026-12-10', status: 'work', hours1: 0, hours15: 0, hours2: 0, hours3: 0, note: '', ...p })
const H = { hours1: 1, hours15: 2, hours2: 8, hours3: 3 }

describe('แบบการไปทำงานของคนรายวัน', () => {
  it('อ่านจากบันทึก', () => {
    expect(dailyModeOf(null, 'work')).toBe('work')
    expect(dailyModeOf(null, 'off')).toBe('off')
    expect(dailyModeOf(e({ hours15: 2 }), 'work')).toBe('work')
    expect(dailyModeOf(e({ hours2: 8 }), 'work')).toBe('holiday') // นักขัตฤกษ์ที่บันทึกแบบเก่า
    expect(dailyModeOf(e({ status: 'off', hours15: 1.5 }), 'off')).toBe('holiday') // วันหยุดที่มีชั่วโมง
    expect(dailyModeOf(e({ status: 'off' }), 'off')).toBe('off')
    expect(dailyModeOf(e({ status: 'leave' }), 'work')).toBe('leave')
  })

  it('บันทึกเป็นสถานะเดิม', () => {
    expect(['work', 'holiday', 'off', 'leave'].map((m) => statusOfDailyMode(m as never))).toEqual(['work', 'off', 'off', 'leave'])
  })

  it('ชั่วโมงที่บันทึก: ทำงานปกติไม่มี 2 เท่า / หยุดและลาไม่มีชั่วโมง', () => {
    expect(dailyHours('work', H)).toEqual({ ...H, hours2: 0 })
    expect(dailyHours('holiday', H)).toEqual(H)
    expect(dailyHours('off', H)).toEqual({ hours1: 0, hours15: 0, hours2: 0, hours3: 0 })
    expect(dailyHours('leave', H)).toEqual({ hours1: 0, hours15: 0, hours2: 0, hours3: 0 })
  })

  it('แถวที่แสดง', () => {
    const zero = { hours1: 0, hours15: 0, hours2: 0, hours3: 0 }
    expect(dailyRates('work', zero, false)).toEqual(['hours15'])
    expect(dailyRates('holiday', zero, false)).toEqual(['hours2', 'hours3'])
    expect(dailyRates('work', zero, true)).toEqual(['hours1', 'hours15', 'hours3']) // ไม่มี 2 เท่าในวันทำงานปกติ
    expect(dailyRates('off', H, true)).toEqual([])
    expect(dailyRates('work', { ...zero, hours3: 2 }, false)).toEqual(['hours15', 'hours3']) // มีชั่วโมงอยู่แล้วยังแสดง
    expect(dailyHiddenCount('work', ['hours15'])).toBe(2)
    expect(dailyHiddenCount('off', [])).toBe(0)
  })

  it('ทำงานวันหยุด 8 ชม. ผ่านหน้าบันทึก → สรุปรอบได้ 1,600', () => {
    const daily = { payType: 'daily' as const, salary: 800, cutoffDay: null, payday: null }
    const saved = e({ status: statusOfDailyMode('holiday'), ...dailyHours('holiday', { hours1: 0, hours15: 0, hours2: 8, hours3: 0 }) })
    const s = summarizeCycle(daily, [], [saved], cycleFor('2026-12-10', null))
    expect(s.salary + s.ot.total).toBe(1600)
  })
})
