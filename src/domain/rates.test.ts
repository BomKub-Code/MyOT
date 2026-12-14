import { describe, expect, it } from 'vitest'
import { rateHint, visibleRates } from './rates'

describe('เรทที่แสดงตามแบบการจ่าย', () => {
  it('รายเดือน: 1 / 1.5 / 3', () => {
    expect(visibleRates('monthly')).toEqual(['hours1', 'hours15', 'hours3'])
  })
  it('รายวัน: 1.5 / 2 / 3', () => {
    expect(visibleRates('daily')).toEqual(['hours15', 'hours2', 'hours3'])
  })
  it('ข้อมูลเก่าที่ไม่มี payType นับเป็นรายเดือน', () => {
    expect(visibleRates(undefined)).toEqual(['hours1', 'hours15', 'hours3'])
  })
  it('เรทนอกชุดที่มีชั่วโมงอยู่แล้วยังแสดง (ไม่ซ่อนข้อมูลที่บันทึกไว้)', () => {
    expect(visibleRates('monthly', { hours2: 4 })).toEqual(['hours1', 'hours15', 'hours2', 'hours3'])
    expect(visibleRates('daily', { hours1: 0 })).toEqual(['hours15', 'hours2', 'hours3'])
  })
  it('แสดงทุกเรท', () => {
    expect(visibleRates('daily', {}, true)).toEqual(['hours1', 'hours15', 'hours2', 'hours3'])
  })
  it('คำอธิบายทำงานวันหยุดอยู่ที่ 1 เท่าสำหรับรายเดือน และ 2 เท่าสำหรับรายวัน', () => {
    expect(rateHint('hours1', 'monthly')).toBe('ทำงานวันหยุด')
    expect(rateHint('hours2', 'daily')).toBe('ทำงานวันหยุด')
    expect(rateHint('hours2', 'monthly')).toBe('สองแรง')
  })
})
