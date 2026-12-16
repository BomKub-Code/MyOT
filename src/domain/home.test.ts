import { describe, expect, it } from 'vitest'
import { daypartOf, greeting, weekInsight } from './home'
import type { OtEntry } from './types'

const e = (p: Partial<OtEntry>): OtEntry => ({ workDate: '2026-12-15', status: 'work', hours1: 0, hours15: 0, hours2: 0, hours3: 0, note: '', ...p })
const tue = { name: 'ก้อย', hour: 18, today: '2026-12-15' }

describe('หน้าหลัก', () => {
  it('ช่วงเวลา', () => expect([2, 8, 13, 18, 22].map(daypartOf)).toEqual(['night', 'morning', 'afternoon', 'evening', 'night']))
  it('ทักตามเวลาเมื่อไม่มีเรื่องสำคัญกว่า', () => {
    expect(greeting(tue)).toBe('เหนื่อยไหม คุณก้อย')
    expect(greeting({ ...tue, today: '2026-12-18' })).toBe('รอดมาถึงวันศุกร์แล้ว')
  })
  it('เรื่องสำคัญกว่ามาก่อน', () => {
    expect(greeting({ ...tue, entry: e({ hours15: 4 }) })).toBe('วันนี้หนักเลย พักก่อนนะ')
    expect(greeting({ ...tue, entry: e({ status: 'leave' }) })).toBe('พักให้เต็มที่นะ')
    expect(greeting({ ...tue, entry: e({}) })).toBe('วันนี้ได้กลับเร็ว')
    expect(greeting({ ...tue, entry: e({ hours15: 4 }), isPayday: true })).toContain('เงินออกแล้ว')
  })
})

describe('ประโยคบอกสัปดาห์ที่หนัก', () => {
  const w = (...h: (number | null)[]) => h.map((hours, i) => ({ start: `2026-12-${String(1 + i * 7).padStart(2, '0')}`, end: `2026-12-${String(7 + i * 7).padStart(2, '0')}`, hours }))
  const today = '2026-12-16' // สัปดาห์ที่ 3
  it('ไม่มี OT = ไม่พูดอะไร', () => expect(weekInsight(w(0, 0, 0, null), today)).toBeNull())
  it('เทียบกับสัปดาห์ก่อน', () => {
    expect(weekInsight(w(12, 4, 6.5, null), today)).toBe('สัปดาห์นี้หนักกว่าสัปดาห์ก่อนแล้ว 2 ชม. 30 นาที')
    expect(weekInsight(w(7, 10, 2, null), today)).toBe('สัปดาห์ก่อนหนักสุดของรอบ 10 ชม.')
    expect(weekInsight(w(0, 0, 2, null), today)).toBe('สัปดาห์นี้หนักสุดของรอบ')
    expect(weekInsight(w(9, 1, 0, null), today)).toBe('สัปดาห์ที่หนักสุด 9 ชม.')
  })
  it('รอบเก่า (วันนี้อยู่นอกรอบ)', () => expect(weekInsight(w(3, 5, 1, 0), '2027-02-01')).toBe('สัปดาห์ที่หนักสุด 5 ชม.'))
})
