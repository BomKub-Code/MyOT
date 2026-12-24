import { beforeEach, describe, expect, it } from 'vitest'
import { rankPoints } from '../domain/leaderboard'
import { CHECKIN_POINTS, levelOf } from '../domain/level'
import { NetworkError } from './errors'
import { createLocalRepo } from './localRepo'
import { createOfflineRepo } from './offlineRepo'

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

beforeEach(() => {
  globalThis.localStorage = memoryStorage()
})

describe('แต้มเช็กอิน', () => {
  it('บวกเข้าทั้งแต้ม Level และแต้มอันดับ', () => {
    expect(levelOf([], 3).points).toBe(3 * CHECKIN_POINTS)
    expect(rankPoints([], 3)).toBe(3 * CHECKIN_POINTS)
  })

  it('เช็กอินวันเดิมซ้ำ หรือลบบันทึกแล้วลงใหม่ ได้แต้มครั้งเดียว', async () => {
    const repo = createLocalRepo('u')
    const entry = { workDate: '2026-12-24', status: 'work' as const, hours15: 0, hours1: 0, hours3: 0, note: '' }
    await repo.saveEntry(entry)
    await repo.checkIn(entry.workDate)
    await repo.deleteEntry(entry.workDate)
    expect(await repo.listCheckins()).toEqual(['2026-12-24']) // ลบบันทึกแล้วแต้มยังอยู่
    await repo.saveEntry(entry)
    await repo.checkIn(entry.workDate)
    expect(await repo.listCheckins()).toEqual(['2026-12-24'])
  })

  it('เน็ตหลุด: จำไว้ในเครื่อง แล้วส่งตอน flush', async () => {
    const server = createLocalRepo('server')
    let online = false
    const guard = <T extends unknown[], R>(fn: (...a: T) => Promise<R>) => async (...a: T) => {
      if (!online) throw new NetworkError('offline')
      return fn(...a)
    }
    const repo = createOfflineRepo({ ...server, listCheckins: guard(server.listCheckins), checkIn: guard(server.checkIn) }, 'u', memoryStorage())
    await repo.checkIn('2026-12-24')
    expect(await repo.listCheckins()).toEqual(['2026-12-24'])
    expect(await server.listCheckins()).toEqual([])
    expect(repo.pendingCount()).toBe(0) // ไม่โชว์เป็นรายการค้าง
    online = true
    await repo.flush()
    expect(await server.listCheckins()).toEqual(['2026-12-24'])
    expect(await repo.listCheckins()).toEqual(['2026-12-24'])
  })
})
