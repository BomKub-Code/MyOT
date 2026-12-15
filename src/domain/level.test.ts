import { describe, expect, it } from 'vitest'
import { levelOf, MAX_LEVEL, pointsFor, titleFor, titleOf } from './level'
import type { OtEntry } from './types'

const entry = (i: number, p: Partial<OtEntry> = {}): OtEntry => ({
  workDate: `2026-01-${i}`, status: 'work', hours1: 0, hours15: 0, hours2: 0, hours3: 0, note: '', ...p,
})
const days = (n: number, p: Partial<OtEntry> = {}) => Array.from({ length: n }, (_, i) => entry(i, p))

describe('Level', () => {
  it('ยังไม่มีบันทึก = ไฟยังแรง 0 แต้ม', () => {
    expect(levelOf([])).toMatchObject({ level: 1, name: 'ไฟยังแรง', points: 0, left: 10, nextTitle: { name: 'ไฟเริ่มริบหรี่', from: 10 }, progress: 0 })
  })
  it('วันทำงาน 10 แต้ม OT ชั่วโมงละ 2 แต้ม ทุกเรทเท่ากัน', () => {
    expect(levelOf([entry(1, { hours15: 2 }), entry(2, { hours1: 1, hours3: 1.5 })]).points).toBe(29)
  })
  it('ลาและวันหยุดไม่ได้แต้ม แต่ไปทำงานวันหยุดได้', () => {
    expect(levelOf([entry(1, { status: 'leave' }), entry(2, { status: 'off' })]).points).toBe(0)
    expect(levelOf([entry(3, { status: 'off', hours2: 8 })])).toMatchObject({ days: 1, points: 26 })
  })
  it('ทุก Level ใช้แต้มมากกว่า Level ก่อนหน้า ครบ 100', () => {
    for (let n = 2; n <= MAX_LEVEL; n++) expect(pointsFor(n)).toBeGreaterThan(pointsFor(n - 1))
    expect([2, 10, 50, 100].map(pointsFor)).toEqual([10, 270, 3430, 9850])
  })
  it('เลื่อนพอดีเกณฑ์ และบอกแต้มที่ขาด', () => {
    expect(levelOf(days(1))).toMatchObject({ level: 2, left: 20, progress: 0 })
    expect(levelOf(days(26))).toMatchObject({ level: 9, name: 'ไฟยังแรง', left: 10 })
    expect(levelOf(days(27))).toMatchObject({ level: 10, name: 'ไฟเริ่มริบหรี่', progress: 0 })
  })
  it('ชื่อเปลี่ยนทุก 10 Level', () => {
    expect([1, 9, 10, 19, 20, 99, 100].map(titleOf)).toEqual(['ไฟยังแรง', 'ไฟยังแรง', 'ไฟเริ่มริบหรี่', 'ไฟเริ่มริบหรี่', 'กาแฟแก้วที่สาม', 'เฟอร์นิเจอร์โรงงาน', 'ผีเฝ้าโรงงาน'])
  })
  it('ไม่มี OT เลยก็ถึง Level 100 ได้ และไม่มีถัดไป', () => {
    expect(levelOf(days(985))).toMatchObject({ level: 100, name: 'ผีเฝ้าโรงงาน', left: null, nextTitle: null, progress: 1 })
  })
  it('ฉายาตามที่ทำงาน', () => {
    expect(titleFor('ผีเฝ้าโรงงาน', 'office')).toBe('ผีเฝ้าออฟฟิศ')
    expect(titleFor('ผีเฝ้าโรงงาน', 'factory')).toBe('ผีเฝ้าโรงงาน')
  })
  it('นาทีที่หารไม่ลงตัวไม่ทำให้แต้มขาด (20 นาที × 3 = 1 ชม.)', () => {
    expect(levelOf(days(3, { hours15: 0.3333 })).points).toBe(31)
    expect(levelOf([entry(1, { hours15: 0.1 + 0.2 + 0.7 })]).points).toBe(12)
  })
})
