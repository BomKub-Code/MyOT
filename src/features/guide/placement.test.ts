import { describe, expect, it } from 'vitest'
import { bubbleWidth, placeBubble } from './placement'

describe('ตำแหน่งกล่องไกด์', () => {
  it('มือถือแนวตั้ง: อยู่ใต้ส่วนที่ชี้ เต็มความกว้าง', () => {
    const w = bubbleWidth(390)
    expect(w).toBe(358)
    expect(placeBubble({ x: 16, y: 115, w: 358, h: 48, vw: 390, vh: 844 }, w, 190, 'below')).toMatchObject({ side: 'below', left: 16, top: 185 })
  })
  it('iPad: ปุ่มบันทึกอยู่บน ๆ ด้านบนไม่พอ ย้ายไปด้านล่าง', () => {
    expect(placeBubble({ x: 460, y: 200, w: 340, h: 130, vw: 820, vh: 1180 }, 340, 215, 'above').side).toBe('below')
  })
  it('มือถือแนวนอน: สูงไม่พอ ย้ายไปด้านข้างและไม่ล้นจอ', () => {
    const p = placeBubble({ x: 104, y: 20, w: 330, h: 270, vw: 844, vh: 390 }, 340, 215, 'below')
    expect(p.side).toBe('right')
    expect(p.left + 340).toBeLessThanOrEqual(844)
    expect(p.top).toBeGreaterThanOrEqual(0)
  })
  it('ไม่มีที่พอเลย: ยังอยู่ในจอ', () => {
    const p = placeBubble({ x: 16, y: 12, w: 600, h: 300, vw: 640, vh: 360 }, 416, 200, 'below')
    expect(p.top + 200).toBeLessThanOrEqual(360)
    expect(p.left).toBeGreaterThanOrEqual(0)
  })
})
