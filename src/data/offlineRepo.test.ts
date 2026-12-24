import { beforeEach, describe, expect, it } from 'vitest'
import type { OtEntry } from '../domain/types'
import { NetworkError } from './errors'
import { createLocalRepo } from './localRepo'
import { createOfflineRepo } from './offlineRepo'
import type { Repo } from './repo'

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

/** ระบบปลายทางจำลอง ปิด/เปิดเน็ตได้ */
function fakeRemote() {
  globalThis.localStorage = memoryStorage()
  const server = createLocalRepo('server')
  const state = { online: true }
  const guard = <T extends unknown[], R>(fn: (...a: T) => Promise<R>) => async (...a: T) => {
    if (!state.online) throw new NetworkError('offline')
    return fn(...a)
  }
  const remote: Repo = {
    getProfile: guard(server.getProfile),
    saveProfile: guard(server.saveProfile),
    listIncomeItems: guard(server.listIncomeItems),
    replaceIncomeItems: guard(server.replaceIncomeItems),
    listEntries: guard(server.listEntries),
    getEntry: guard(server.getEntry),
    saveEntry: guard(server.saveEntry),
    deleteEntry: guard(server.deleteEntry),
    writeEntries: guard(server.writeEntries),
    getAvatarImage: guard(server.getAvatarImage),
    saveAvatarImage: guard(server.saveAvatarImage),
    recordVisits: guard(server.recordVisits),
    listCheckins: guard(server.listCheckins),
    checkIn: guard(server.checkIn),
    getMembership: guard(server.getMembership),
    joinLeaderboard: guard(server.joinLeaderboard),
    leaveLeaderboard: guard(server.leaveLeaderboard),
    getRanking: guard(server.getRanking),
    deleteAccount: guard(server.deleteAccount),
  }
  return { remote, server, state }
}

const entry = (workDate: string, hours15 = 2): OtEntry => ({ workDate, status: 'work', hours15, hours1: 0, hours3: 0, note: '' })

let f: ReturnType<typeof fakeRemote>
let repo: ReturnType<typeof createOfflineRepo>
beforeEach(() => {
  f = fakeRemote()
  repo = createOfflineRepo(f.remote, 'u1', memoryStorage())
})

describe('offlineRepo: รูปโปรไฟล์', () => {
  it('เน็ตหลุด: ยังเห็นรูปเดิม แต่เปลี่ยนรูปไม่ได้', async () => {
    await repo.saveAvatarImage('data:image/jpeg;base64,AAAA')
    f.state.online = false
    expect(await repo.getAvatarImage()).toBe('data:image/jpeg;base64,AAAA')
    await expect(repo.saveAvatarImage(null)).rejects.toBeInstanceOf(NetworkError)
    expect(await repo.getAvatarImage()).toBe('data:image/jpeg;base64,AAAA')
  })
})

describe('offlineRepo: วันที่เข้าแอป', () => {
  it('เข้าแอปตอนเน็ตหลุด: จำไว้ในเครื่อง แล้วส่งขึ้นระบบในครั้งถัดไป', async () => {
    const sent = () => JSON.parse(localStorage.getItem('myot:data:server')!).visits
    await repo.recordVisits(['2026-12-13'])
    f.state.online = false
    await repo.recordVisits(['2026-12-14'])
    expect(sent()).toEqual(['2026-12-13'])
    expect(repo.pendingCount()).toBe(0) // ไม่โชว์เป็นรายการค้าง
    f.state.online = true
    await repo.recordVisits(['2026-12-15'])
    expect(sent()).toEqual(['2026-12-13', '2026-12-14', '2026-12-15'])
  })
})

describe('offlineRepo: ลบบัญชี', () => {
  it('เน็ตหลุด: ลบไม่ได้ (ไม่ค้างไว้ลบทีหลัง) และสำเนาในเครื่องยังอยู่', async () => {
    await repo.saveEntry(entry('2026-12-18'))
    f.state.online = false
    await expect(repo.deleteAccount({ reasons: [], note: '' })).rejects.toBeInstanceOf(NetworkError)
    expect(repo.pendingCount()).toBe(0)
    expect(await repo.getEntry('2026-12-18')).toEqual(entry('2026-12-18'))
  })

  it('ออนไลน์: ลบบนระบบแล้วล้างสำเนาและรายการค้างในเครื่อง', async () => {
    f.state.online = false
    await repo.saveEntry(entry('2026-12-19')) // ค้างไว้ 1 รายการ
    f.state.online = true
    await repo.deleteAccount({ reasons: ['not_using'], note: '' })
    expect(repo.pendingCount()).toBe(0)
    f.state.online = false
    expect(await repo.getEntry('2026-12-19')).toBeNull()
  })
})

describe('offlineRepo', () => {
  it('ออนไลน์: บันทึกตรงขึ้นระบบ ไม่มีรายการค้าง', async () => {
    await repo.saveEntry(entry('2026-12-18'))
    expect(await f.server.getEntry('2026-12-18')).toEqual(entry('2026-12-18'))
    expect(repo.pendingCount()).toBe(0)
  })

  it('เน็ตหลุด: บันทึกได้ เห็นในหน้าจอทันที และค้างไว้ 1 รายการ', async () => {
    f.state.online = false
    await repo.saveEntry(entry('2026-12-18'))
    expect(repo.pendingCount()).toBe(1)
    expect(await repo.getEntry('2026-12-18')).toEqual(entry('2026-12-18'))
    expect(await f.server.getEntry('2026-12-18')).toBeNull()
  })

  it('เน็ตกลับมา: flush ส่งขึ้นระบบ แล้วไม่มีรายการค้าง', async () => {
    f.state.online = false
    await repo.saveEntry(entry('2026-12-18'))
    f.state.online = true
    expect(await repo.flush()).toBe(0)
    expect(await f.server.getEntry('2026-12-18')).toEqual(entry('2026-12-18'))
  })

  it('แก้วันเดิมหลายครั้งตอนออฟไลน์ เก็บแค่ครั้งล่าสุด', async () => {
    f.state.online = false
    await repo.saveEntry(entry('2026-12-18', 2))
    await repo.saveEntry(entry('2026-12-18', 3))
    expect(repo.pendingCount()).toBe(1)
    f.state.online = true
    await repo.flush()
    expect((await f.server.getEntry('2026-12-18'))?.hours15).toBe(3)
  })

  it('ลบตอนออฟไลน์ แล้วส่งการลบตอนเน็ตกลับมา', async () => {
    await repo.saveEntry(entry('2026-12-18'))
    f.state.online = false
    await repo.deleteEntry('2026-12-18')
    expect(await repo.getEntry('2026-12-18')).toBeNull()
    f.state.online = true
    await repo.flush()
    expect(await f.server.getEntry('2026-12-18')).toBeNull()
  })

  it('เปิดแอปตอนออฟไลน์: ใช้ข้อมูลที่เคยโหลดไว้', async () => {
    await f.server.saveProfile({ salary: 18000, cutoffDay: 20, payday: null })
    await f.server.saveEntry(entry('2026-12-09'))
    await repo.getProfile()
    await repo.listEntries('2026-12-01', '2026-12-31')
    f.state.online = false
    expect(await repo.getProfile()).toEqual({ salary: 18000, cutoffDay: 20, payday: null })
    expect(await repo.listEntries('2026-12-01', '2026-12-31')).toEqual([entry('2026-12-09')])
  })

  it('แก้รายได้ตอนออฟไลน์ไม่ได้ (แจ้ง error)', async () => {
    f.state.online = false
    await expect(repo.saveProfile({ salary: 1, cutoffDay: null, payday: null })).rejects.toBeInstanceOf(NetworkError)
  })
})

describe('offlineRepo: ลงหลายวันพร้อมกัน', () => {
  const days = ['2026-12-17', '2026-12-18', '2026-12-21']
  const list = (r: Repo) => r.listEntries('2026-12-01', '2026-12-31')
  it('มีเน็ต: ขึ้นระบบทั้งชุด และยกเลิกได้โดยของเดิมกลับมา', async () => {
    await repo.saveEntry(entry('2026-12-17', 5))
    await repo.writeEntries(days.map((d) => entry(d, 2)))
    expect((await list(f.server)).map((e) => e.hours15)).toEqual([2, 2, 2])
    await repo.writeEntries([entry('2026-12-17', 5)], ['2026-12-18', '2026-12-21'])
    expect(await list(f.server)).toEqual([entry('2026-12-17', 5)])
    expect(repo.pendingCount()).toBe(0)
  })
  it('เน็ตหลุด: เห็นทันที ค้างส่งทุกวัน แล้วส่งครบเมื่อเน็ตกลับ', async () => {
    f.state.online = false
    await repo.writeEntries(days.map((d) => entry(d, 2)))
    expect((await list(repo)).map((e) => e.workDate)).toEqual(days)
    expect(repo.pendingCount()).toBe(3)
    await repo.writeEntries([], ['2026-12-18']) // ยกเลิกบางวันทั้งที่ยังไม่ได้ส่ง
    expect(repo.pendingCount()).toBe(3)
    f.state.online = true
    expect(await repo.flush()).toBe(0)
    expect((await list(f.server)).map((e) => e.workDate)).toEqual(['2026-12-17', '2026-12-21'])
  })
})
