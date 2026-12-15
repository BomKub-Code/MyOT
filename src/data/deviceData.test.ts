import { beforeEach, describe, expect, it } from 'vitest'
import { clearDeviceData } from './deviceData'

function memoryStorage(init: Record<string, string>): Storage {
  const mem = new Map(Object.entries(init))
  return {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => void mem.set(k, v),
    removeItem: (k) => void mem.delete(k),
    clear: () => mem.clear(),
    key: (i) => [...mem.keys()][i] ?? null,
    get length() {
      return mem.size
    },
  }
}
const cache = (pending: unknown[] = []) => JSON.stringify({ profile: { salary: 18000 }, pending })
const left = (s: Storage) => Array.from({ length: s.length }, (_, i) => s.key(i))

let s: Storage
beforeEach(() => {
  s = memoryStorage({
    'myot:cache:me': cache([{ kind: 'delete', date: '2026-12-15' }]),
    'myot:cache:old': cache(),
    'myot:cache:unsent': cache([{ kind: 'delete', date: '2026-12-14' }]),
    'myot:theme': 'dark',
  })
})

describe('ล้างสำเนาในเครื่อง', () => {
  it('ออกจากระบบเอง: ลบของตัวเองทั้งหมด เก็บของบัญชีอื่นที่ยังไม่ได้ส่ง และการตั้งค่าหน้าจอ', () => {
    clearDeviceData('me', s)
    expect(left(s)).toEqual(['myot:cache:unsent', 'myot:theme'])
  })
  it('หลุดจากระบบเอง (ไม่รู้ว่าใคร): ไม่ลบรายการที่ยังไม่ได้ส่ง', () => {
    clearDeviceData(null, s)
    expect(left(s)).toEqual(['myot:cache:me', 'myot:cache:unsent', 'myot:theme'])
  })
})
