import { describe, expect, it } from 'vitest'
import { DEFAULT_AVATAR } from './avatar'
import { myStanding, rankPoints, shiftPeriod, visibleIn, type RankRow } from './leaderboard'
import type { OtEntry } from './types'

const e = (p: Partial<OtEntry>): OtEntry => ({ workDate: '2026-12-01', status: 'work', hours1: 0, hours15: 0, hours2: 0, hours3: 0, note: '', ...p })
const row = (place: number, name: string, points: number, isMe = false): RankRow => ({ place, name, points, isMe, avatar: DEFAULT_AVATAR, level: 1, otHours: 0 })

describe('แต้มอันดับ', () => {
  it('วันละ 10 + OT ชม. ละ 2 ไม่เกินวันละ 4 ชม.', () => {
    expect(rankPoints([e({ hours15: 2 })])).toBe(14)
    expect(rankPoints([e({ hours15: 4 }), e({ hours15: 16 })])).toBe(36)
    expect(rankPoints([e({ status: 'off', hours1: 8, hours3: 2 })])).toBe(18)
  })
  it('ลาและหยุดไม่ได้แต้ม', () => expect(rankPoints([e({ status: 'leave' }), e({ status: 'off' })])).toBe(0))
})

describe('ช่วงที่เปิดเผย', () => {
  it('ทั้งเดือนที่เข้าร่วม แต่ไม่รวมก่อนหน้านั้น แม้ดูทั้งปี', () => {
    expect(visibleIn('2026-12-01', { year: 2026, month: 12 }, '2026-12-16')).toBe(true)
    expect(visibleIn('2026-11-30', { year: 2026, month: 11 }, '2026-12-16')).toBe(false)
    expect(visibleIn('2026-11-30', { year: 2026, month: null }, '2026-12-16')).toBe(false)
    expect(visibleIn('2026-12-01', { year: 2026, month: null }, '2026-12-16')).toBe(true)
  })
  it('เลื่อนได้ตั้งแต่เดือนที่เข้าร่วมถึงเดือนนี้ ข้ามปีได้', () => {
    expect(shiftPeriod({ year: 2027, month: 1 }, -1, '2026-12-16', '2027-02-03')).toEqual({ year: 2026, month: 12 })
    expect(shiftPeriod({ year: 2026, month: 12 }, -1, '2026-12-16', '2027-02-03')).toBeNull()
    expect(shiftPeriod({ year: 2026, month: 12 }, 1, '2026-12-16', '2027-02-03')).toEqual({ year: 2027, month: 1 })
    expect(shiftPeriod({ year: 2027, month: 2 }, 1, '2026-12-16', '2027-02-03')).toBeNull()
    expect(shiftPeriod({ year: 2027, month: null }, -1, '2026-12-16', '2027-02-03')).toEqual({ year: 2026, month: null })
  })
})

describe('ประโยคบอกตำแหน่ง', () => {
  it('ตามสถานการณ์', () => {
    expect(myStanding({ players: 1, rows: [row(1, 'ก', 10, true)] }, false)).toContain('คนเดียว')
    expect(myStanding({ players: 2, rows: [row(1, 'ก', 30, true), row(2, 'ข', 10)] }, false)).toContain('นำอยู่')
    expect(myStanding({ players: 2, rows: [row(1, 'ข', 30), row(2, 'ก', 10, true)] }, false)).toBe('อีก 21 แต้มแซง ข')
    expect(myStanding({ players: 2, rows: [row(1, 'ข', 30), row(2, 'ก', 10, true)] }, true)).toBe('คุณได้อันดับ 2 จาก 2 คน')
    expect(myStanding({ players: 1, rows: [row(1, 'ข', 30)] }, false)).toContain('ลงวันทำงานก่อน')
  })
  it('แต้มเท่ากันไม่บอกให้แซงกันเอง', () => {
    expect(myStanding({ players: 3, rows: [row(1, 'ข', 30), row(2, 'ค', 10), row(2, 'ก', 10, true)] }, false)).toBe('อีก 21 แต้มแซง ข')
  })
  it('อยู่นอก 50 อันดับแรก ไม่บอกชื่อคนก่อนหน้าผิดคน', () => {
    expect(myStanding({ players: 90, rows: [row(50, 'ข', 30), row(80, 'ก', 10, true)] }, false)).toBe('คุณอยู่อันดับ 80 จาก 90 คน')
  })
})
