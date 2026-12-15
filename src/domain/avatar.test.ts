import { describe, expect, it } from 'vitest'
import { centerSquare, DEFAULT_AVATAR, initialOf, parseAvatar } from './avatar'

describe('รูปโปรไฟล์', () => {
  it('ไม่มีค่า หรือค่าที่ไม่รู้จัก = ค่าเริ่มต้น', () => {
    expect(parseAvatar(null)).toEqual(DEFAULT_AVATAR)
    expect(parseAvatar({ kind: 'video', color: 'blue' })).toEqual({ kind: 'face', color: 'blue' })
    expect(parseAvatar({ kind: 'letter', color: 'red' })).toEqual({ kind: 'letter', color: 'green' })
  })
  it('ตัวอักษรแรกข้ามสระหน้า', () => {
    expect(['สมชาย', 'เอก', 'แป้ง', ' ice', '', null].map(initialOf)).toEqual(['ส', 'อ', 'ป', 'I', '?', '?'])
  })
  it('ตัดกลางรูปทั้งแนวนอนและแนวตั้ง', () => {
    expect(centerSquare(4000, 3000)).toEqual({ x: 500, y: 0, size: 3000 })
    expect(centerSquare(1080, 1920)).toEqual({ x: 0, y: 420, size: 1080 })
  })
})
