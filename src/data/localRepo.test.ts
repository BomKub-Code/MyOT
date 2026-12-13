import { beforeEach, describe, expect, it } from 'vitest'
import { createLocalRepo } from './localRepo'

// localStorage จำลองแบบง่ายสำหรับรันใน Node
beforeEach(() => {
  const mem = new Map<string, string>()
  globalThis.localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
    clear: () => mem.clear(),
    key: () => null,
    length: 0,
  } as Storage
})

describe('localRepo', () => {
  it('ผู้ใช้ใหม่ยังไม่มีโปรไฟล์', async () => {
    expect(await createLocalRepo('u1').getProfile()).toBeNull()
  })

  it('บันทึกโปรไฟล์และรายการรายได้ แล้วอ่านกลับได้ตามลำดับ', async () => {
    const repo = createLocalRepo('u1')
    await repo.saveProfile({ salary: 18000, cutoffDay: 20, payday: null })
    await repo.replaceIncomeItems([
      { id: 'b', name: 'ค่าอาหาร', amount: 20, perDay: true, sortOrder: 1 },
      { id: 'a', name: 'ค่าความรู้', amount: 1000, perDay: false, sortOrder: 0 },
    ])
    expect(await repo.getProfile()).toEqual({ salary: 18000, cutoffDay: 20, payday: null })
    expect((await repo.listIncomeItems()).map((i) => i.name)).toEqual(['ค่าความรู้', 'ค่าอาหาร'])
  })

  it('ข้อมูลแยกตามผู้ใช้', async () => {
    await createLocalRepo('u1').saveProfile({ salary: 18000, cutoffDay: null, payday: null })
    expect(await createLocalRepo('u2').getProfile()).toBeNull()
  })
})
