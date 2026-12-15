import { describe, expect, it } from 'vitest'
import { formatDuration, fromMinutes, hoursFromParts, parseHoursInput, splitHours, toMinutes } from './pay'

const min = (h: number | null) => (h === null ? null : toMinutes(h))

describe('parseHoursInput (ละเอียดถึงนาที)', () => {
  it.each([
    ['2', 120],
    ['2.5', 150],
    ['2,5', 150],
    ['.5', 30],
    ['3.', 180],
    [' 4 ', 240],
    ['2 ชม.', 120],
    ['2:30', 150],
    ['1:15', 75],
    ['2:05', 125],
    ['2 ชม. 5 นาที', 125],
    ['2ชม5น', 125],
    ['45 นาที', 45],
    ['4 นาที', 4],
    ['', 0],
    ['0', 0],
  ])('"%s" → %d นาที', (input, expected) => expect(min(parseHoursInput(input))).toBe(expected))

  it('เกินสูงสุดใช้ค่าสูงสุด', () => expect(parseHoursInput('20')).toBe(16))

  it.each(['abc', '-1', '2..5', '1:75', '2:3:4', '1e3', 'ชม.'])('"%s" → null (พิมพ์ผิด)', (input) =>
    expect(parseHoursInput(input)).toBeNull(),
  )
})

describe('ช่อง ชม. + นาที', () => {
  it.each([
    ['2', '5', 125],
    ['', '45', 45],
    ['3', '', 180],
    ['', '', 0],
    ['1', '90', 150], // นาทีเกิน 60 รวมเป็นชั่วโมงให้
    ['20', '0', 960], // ไม่เกิน 16 ชม.
  ])('%s ชม. %s นาที → %d นาที', (h, m, expected) => expect(min(hoursFromParts(h, m))).toBe(expected))

  it.each([['a', '0'], ['1', 'x'], ['-1', '0'], ['1.5', '0']])('%s / %s → null', (h, m) => expect(hoursFromParts(h, m)).toBeNull())
})

describe('แปลงนาทีไปกลับได้ตรงทุกนาที', () => {
  it('0–960 นาที', () => {
    for (let m = 0; m <= 960; m++) expect(toMinutes(fromMinutes(m))).toBe(m)
  })
  it('ทศนิยม 4 ตำแหน่ง (ตรงกับคอลัมน์ในฐานข้อมูล)', () => {
    expect(fromMinutes(5)).toBe(0.0833)
    expect(fromMinutes(125)).toBe(2.0833)
  })
})

describe('แสดงผล', () => {
  it.each([
    [2, '2 ชม.'],
    [fromMinutes(125), '2 ชม. 5 นาที'],
    [0.75, '45 นาที'],
    [0, '0 ชม.'],
    [2.5, '2 ชม. 30 นาที'],
  ])('%d → %s', (h, s) => expect(formatDuration(h)).toBe(s))
  it('splitHours', () => expect(splitHours(fromMinutes(484))).toEqual({ h: 8, m: 4 }))
})

describe('เงิน OT ตามนาที', () => {
  it('1.5 เท่า 2 ชม. 5 นาที ค่าแรง 75/ชม. ≈ 234.38', async () => {
    const { entryOtAmount } = await import('./pay')
    const amount = entryOtAmount({ status: 'work', hours15: fromMinutes(125), hours1: 0, hours3: 0 }, 75)
    expect(amount).toBeCloseTo(234.37, 1)
  })
})
