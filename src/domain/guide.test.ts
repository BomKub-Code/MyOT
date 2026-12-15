import { describe, expect, it } from 'vitest'
import { guideSteps, hoursCta, hoursGuide, nextStep, prevStep } from './guide'

describe('ไกด์ครั้งแรก', () => {
  it('ปกติมี 3 ขั้น เดินหน้าและถอยหลังได้', () => {
    expect(guideSteps(false)).toEqual([1, 2, 3])
    expect(nextStep(1, false)).toBe(2)
    expect(nextStep(2, false)).toBe(3)
    expect(prevStep(3, false)).toBe(2)
    expect(prevStep(2, false)).toBe(1)
  })
  it('วันที่ไม่มีช่องชั่วโมง ข้ามขั้นที่ 2 ทั้งไปและกลับ', () => {
    expect(guideSteps(true)).toEqual([1, 3])
    expect(nextStep(1, true)).toBe(3)
    expect(prevStep(3, true)).toBe(1)
  })
  it('บอกช่องเรทตามแบบการจ่ายและแบบวัน', () => {
    expect(hoursGuide('monthly', 'work').body).toContain('1.5 เท่า')
    expect(hoursGuide('daily', 'work').body).toContain('1.5 เท่า')
    expect(hoursGuide('monthly', 'off').body).toContain('ช่อง 1 เท่า')
    expect(hoursGuide('daily', 'holiday').body).toContain('ช่อง 2 เท่า')
  })
  it('ปุ่มไปต่อเปลี่ยนตามชั่วโมงที่ใส่', () => {
    expect(hoursCta('work', true)).toBe('ใส่แล้ว ไปต่อ')
    expect(hoursCta('work', false)).toBe('วันนี้ไม่มีโอที')
    expect(hoursCta('off', false)).toBe('ไม่ได้ไปทำงาน')
  })
})
