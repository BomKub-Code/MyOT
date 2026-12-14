import { describe, expect, it } from 'vitest'
import { parseHoursInput } from './pay'

describe('parseHoursInput', () => {
  it.each([
    ['2', 2],
    ['2.5', 2.5],
    ['2,5', 2.5],
    ['.5', 0.5],
    ['3.', 3],
    ['8', 8],
    [' 4 ', 4],
    ['2 ชม.', 2],
    ['2:30', 2.5],
    ['1:15', 1.5], // ปัดเป็นครึ่งชั่วโมงที่ใกล้สุด
    ['2.2', 2],
    ['2.8', 3],
    ['', 0],
    ['0', 0],
  ])('"%s" → %d', (input, expected) => expect(parseHoursInput(input)).toBe(expected))

  it('เกินสูงสุดใช้ค่าสูงสุด', () => expect(parseHoursInput('20')).toBe(16))

  it.each(['abc', '-1', '2..5', '1:75', '2:3:4', '1e3'])('"%s" → null (พิมพ์ผิด)', (input) =>
    expect(parseHoursInput(input)).toBeNull(),
  )
})
