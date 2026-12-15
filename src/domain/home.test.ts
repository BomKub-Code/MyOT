import { describe, expect, it } from 'vitest'
import { daypartOf, greeting } from './home'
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
