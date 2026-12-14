import { describe, expect, it, vi } from 'vitest'
import { createQueryCache } from './queryCache'

function memoryStorage(): Storage {
  const mem = new Map<string, string>()
  return {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => void mem.set(k, v),
    removeItem: (k) => void mem.delete(k),
    clear: () => mem.clear(),
    key: () => null,
    get length() {
      return mem.size
    },
  }
}

describe('queryCache', () => {
  it('ยังไม่เคยโหลด = undefined, โหลดแล้วจำไว้', async () => {
    const c = createQueryCache(null)
    expect(c.get('a')).toBeUndefined()
    await c.fetch('a', async () => 1)
    expect(c.get('a')).toBe(1)
  })

  it('จำค่า null ได้ (เช่น วันที่ยังไม่บันทึก) ต่างจากยังไม่เคยโหลด', async () => {
    const c = createQueryCache(null)
    await c.fetch('entry', async () => null)
    expect(c.has('entry')).toBe(true)
    expect(c.get('entry')).toBeNull()
  })

  it('ขอ key เดียวกันพร้อมกัน ยิงจริงครั้งเดียว', async () => {
    const c = createQueryCache(null)
    const fn = vi.fn(async () => 'x')
    await Promise.all([c.fetch('k', fn), c.fetch('k', fn), c.fetch('k', fn)])
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('revalidate: ขอใหม่เฉพาะ key ที่ขึ้นต้นตรงกัน และแสดงค่าเดิมระหว่างรอ', async () => {
    const c = createQueryCache(null)
    let n = 0
    await c.fetch('u1|entries|dec', async () => ++n)
    await c.fetch('u1|profile', async () => 'p')
    c.revalidate('u1|entries')
    expect(c.get('u1|entries|dec')).toBe(1) // ยังเห็นค่าเดิม
    await new Promise((r) => setTimeout(r, 0))
    expect(c.get('u1|entries|dec')).toBe(2)
    expect(c.get('u1|profile')).toBe('p')
  })

  it('แจ้งผู้ฟังเมื่อข้อมูลเปลี่ยน', async () => {
    const c = createQueryCache(null)
    const l = vi.fn()
    c.subscribe(l)
    c.set('a', 1)
    expect(l).toHaveBeenCalledTimes(1)
  })

  it('จำลง storage แล้วเปิดใหม่ยังมีข้อมูล, clear ลบหมด', async () => {
    vi.useFakeTimers()
    const s = memoryStorage()
    const c1 = createQueryCache(s)
    c1.set('u1|profile', { salary: 18000 })
    vi.advanceTimersByTime(400)
    const c2 = createQueryCache(s)
    expect(c2.get('u1|profile')).toEqual({ salary: 18000 })
    c2.clear()
    expect(createQueryCache(s).get('u1|profile')).toBeUndefined()
    vi.useRealTimers()
  })

  it('ข้อมูลใน storage เสีย ไม่ทำให้แอปพัง', () => {
    const s = memoryStorage()
    s.setItem('myot:query-cache:v1', '{not json')
    expect(() => createQueryCache(s)).not.toThrow()
  })
})
