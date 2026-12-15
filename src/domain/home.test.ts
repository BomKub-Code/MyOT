import { describe, expect, it } from 'vitest'
import { greeting } from './home'

describe('หน้าหลัก', () => {
  it('ทักทายตามเวลา', () => {
    expect([2, 8, 13, 17, 21].map(greeting)).toEqual(['สวัสดี', 'สวัสดีตอนเช้า', 'สวัสดีตอนบ่าย', 'สวัสดีตอนเย็น', 'สวัสดีตอนค่ำ'])
  })
})
