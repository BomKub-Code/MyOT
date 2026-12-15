import { describe, expect, it } from 'vitest'
import { daySummary, greeting, recentDays } from './home'
import type { OtEntry, Profile } from './types'
import { visitStats } from './visits'

const profile = (p: Partial<Profile> = {}): Profile => ({ payType: 'monthly', salary: 18000, cutoffDay: null, payday: null, ...p })
const entry = (workDate: string, p: Partial<OtEntry> = {}): OtEntry => ({ workDate, status: 'work', hours1: 0, hours15: 0, hours2: 0, hours3: 0, note: '', ...p })

describe('หน้าหลัก', () => {
  it('ทักทายตามเวลา', () => {
    expect([2, 8, 13, 17, 21].map(greeting)).toEqual(['สวัสดี', 'สวัสดีตอนเช้า', 'สวัสดีตอนบ่าย', 'สวัสดีตอนเย็น', 'สวัสดีตอนค่ำ'])
  })
  it('7 วันก่อนหน้า: ลงแล้ว / ยังไม่ได้ลง / วันหยุด (15 ธ.ค. 2569 เป็นวันอังคาร)', () => {
    const days = recentDays(profile(), [entry('2026-12-08'), entry('2026-12-12')], '2026-12-15')
    expect(days.map((d) => d.kind)).toEqual(['done', 'todo', 'todo', 'todo', 'done', 'off', 'todo'])
    expect(days[0].date).toBe('2026-12-08')
  })
  it('วันลาแยกจากวันที่ลงว่าทำงาน', () => {
    const days = recentDays(profile(), [entry('2026-12-14', { status: 'leave' })], '2026-12-15')
    expect(days.at(-1)?.kind).toBe('leave')
  })
  it('วันก่อนเริ่มใช้แอปไม่นับว่าค้าง', () => {
    const days = recentDays(profile({ startedOn: '2026-12-14' }), [], '2026-12-15')
    expect(days.filter((d) => d.kind === 'todo').map((d) => d.date)).toEqual(['2026-12-14'])
  })
  it('สรุปของวัน: รายเดือนคิดเฉพาะโอที รายวันรวมค่าแรง', () => {
    expect(daySummary(profile(), entry('2026-12-15', { hours15: 2 }))).toEqual({ text: 'โอที 2 ชม.', amount: 225 })
    expect(daySummary(profile(), entry('2026-12-15'))).toEqual({ text: 'ไปทำงาน ไม่มีโอที', amount: 0 })
    const daily = profile({ payType: 'daily', salary: 800 })
    expect(daySummary(daily, entry('2026-12-15'))).toEqual({ text: 'ไปทำงาน ไม่มีโอที', amount: 800 })
    expect(daySummary(daily, entry('2026-12-13', { status: 'off', hours2: 8 }))).toEqual({ text: 'ทำงานวันหยุด 8 ชม.', amount: 1600 })
    expect(daySummary(daily, entry('2026-12-15', { status: 'leave' })).text).toBe('ลา')
  })
})

describe('สถิติการเข้าแอป', () => {
  it('นับต่อเนื่องถึงวันนี้ และหยุดตรงวันที่ขาด', () => {
    expect(visitStats(['2026-12-10', '2026-12-12', '2026-12-13', '2026-12-14'], '2026-12-15')).toEqual({ streak: 4, month: 5 })
  })
  it('วันนี้นับเสมอ และต่อเนื่องข้ามเดือนได้', () => {
    expect(visitStats([], '2026-12-15')).toEqual({ streak: 1, month: 1 })
    expect(visitStats(['2026-11-29', '2026-11-30', '2026-12-01'], '2026-12-01')).toEqual({ streak: 3, month: 1 })
  })
})
