import type { ISODate } from '../domain/dates'
import type { IncomeItem, OtEntry, Profile } from '../domain/types'
import { isOffline, NetworkError } from './errors'
import type { Repo } from './repo'

/** การแก้บันทึกที่ยังส่งขึ้นระบบไม่ได้ */
export type PendingOp = { kind: 'save'; entry: OtEntry } | { kind: 'delete'; date: ISODate }

type Cache = {
  profile: Profile | null
  items: IncomeItem[]
  entries: Record<ISODate, OtEntry>
  pending: PendingOp[]
  avatarImage?: string | null // สำเนารูปที่อัปโหลด
  pendingVisits?: ISODate[] // วันที่เข้าแอปตอนไม่มีเน็ต ส่งพร้อมครั้งถัดไป
  checkins?: ISODate[] // สำเนาวันที่เช็กอินแล้ว
  pendingCheckins?: ISODate[] // เช็กอินที่ยังส่งไม่ได้
}

/** แจ้งหน้าจอเมื่อจำนวนรายการค้างเปลี่ยน */
export const PENDING_EVENT = 'myot:pending-changed'

export type OfflineRepo = Repo & {
  /** ส่งรายการที่ค้างขึ้นระบบ คืนจำนวนที่ยังค้าง */
  flush(): Promise<number>
  pendingCount(): number
}

const isNetwork = (e: unknown) => e instanceof NetworkError || isOffline()
const dateOf = (op: PendingOp) => (op.kind === 'save' ? op.entry.workDate : op.date)

/**
 * ห่อ repo ออนไลน์ (Supabase) ให้ใช้ได้ตอนเน็ตหลุด:
 * - อ่าน: ได้จากระบบแล้วเก็บสำเนาไว้ในเครื่อง ถ้าเน็ตหลุดใช้สำเนาแทน
 * - บันทึก/ลบรายวัน: ถ้าเน็ตหลุด เก็บเป็นรายการค้างไว้ แล้วส่งตอนเน็ตกลับมา
 * - แก้รายได้/รอบเงินเดือน: ต้องต่อเน็ต (ไม่บ่อย และกันข้อมูลชนกัน)
 */
export function createOfflineRepo(remote: Repo, userId: string, storage: Storage = localStorage): OfflineRepo {
  const key = `myot:cache:${userId}`
  const read = (): Cache => {
    const raw = storage.getItem(key)
    return raw ? (JSON.parse(raw) as Cache) : { profile: null, items: [], entries: {}, pending: [] }
  }
  const write = (c: Cache) => storage.setItem(key, JSON.stringify(c))
  const update = (fn: (c: Cache) => void) => {
    const c = read()
    const before = c.pending.length
    fn(c)
    write(c)
    if (c.pending.length !== before && typeof window !== 'undefined') window.dispatchEvent(new Event(PENDING_EVENT))
  }

  /** ใส่รายการค้างทับผลจากระบบ เพื่อให้หน้าจอเห็นสิ่งที่ผู้ใช้เพิ่งกดบันทึก */
  const applyPending = (entries: OtEntry[], start: ISODate, end: ISODate, pending: PendingOp[]): OtEntry[] => {
    const map = new Map(entries.map((e) => [e.workDate, e]))
    for (const op of pending) {
      const d = dateOf(op)
      if (d < start || d > end) continue
      if (op.kind === 'save') map.set(d, op.entry)
      else map.delete(d)
    }
    return [...map.values()].sort((a, b) => a.workDate.localeCompare(b.workDate))
  }

  const queue = (op: PendingOp) =>
    update((c) => {
      // เก็บแค่การแก้ล่าสุดของแต่ละวัน
      c.pending = c.pending.filter((p) => dateOf(p) !== dateOf(op)).concat(op)
      if (op.kind === 'save') c.entries[op.entry.workDate] = op.entry
      else delete c.entries[op.date]
    })

  const sendCheckins = async () => {
    for (const date of read().pendingCheckins ?? []) {
      try {
        await remote.checkIn(date)
      } catch (e) {
        if (isNetwork(e)) return // ยังไม่มีเน็ต ไว้ลองใหม่
        throw e
      }
      update((c) => {
        c.pendingCheckins = (c.pendingCheckins ?? []).filter((d) => d !== date)
        c.checkins = [...new Set([...(c.checkins ?? []), date])]
      })
    }
  }

  const repo: OfflineRepo = {
    async getProfile() {
      try {
        const p = await remote.getProfile()
        update((c) => {
          c.profile = p
        })
        return p
      } catch (e) {
        if (isNetwork(e)) return read().profile
        throw e
      }
    },

    async saveProfile(p) {
      await remote.saveProfile(p)
      update((c) => {
        c.profile = p
      })
    },

    async listIncomeItems() {
      try {
        const items = await remote.listIncomeItems()
        update((c) => {
          c.items = items
        })
        return items
      } catch (e) {
        if (isNetwork(e)) return read().items
        throw e
      }
    },

    async replaceIncomeItems(items) {
      await remote.replaceIncomeItems(items)
      update((c) => {
        c.items = items
      })
    },

    async listEntries(start, end) {
      try {
        const fresh = await remote.listEntries(start, end)
        const c = read()
        for (const d of Object.keys(c.entries)) if (d >= start && d <= end) delete c.entries[d]
        for (const e of fresh) c.entries[e.workDate] = e
        write(c)
        return applyPending(fresh, start, end, c.pending)
      } catch (e) {
        if (!isNetwork(e)) throw e
        const c = read()
        const cached = Object.values(c.entries).filter((x) => x.workDate >= start && x.workDate <= end)
        return applyPending(cached, start, end, c.pending)
      }
    },

    async getEntry(date) {
      const list = await repo.listEntries(date, date)
      return list[0] ?? null
    },

    async saveEntry(entry) {
      try {
        await remote.saveEntry(entry)
        update((c) => {
          c.entries[entry.workDate] = entry
          c.pending = c.pending.filter((p) => dateOf(p) !== entry.workDate)
        })
      } catch (e) {
        if (!isNetwork(e)) throw e
        queue({ kind: 'save', entry })
      }
    },

    async deleteEntry(date) {
      try {
        await remote.deleteEntry(date)
        update((c) => {
          delete c.entries[date]
          c.pending = c.pending.filter((p) => dateOf(p) !== date)
        })
      } catch (e) {
        if (!isNetwork(e)) throw e
        queue({ kind: 'delete', date })
      }
    },

    async writeEntries(save, remove = []) {
      const ops: PendingOp[] = [...save.map((entry): PendingOp => ({ kind: 'save', entry })), ...remove.map((date): PendingOp => ({ kind: 'delete', date }))]
      let sent = true
      try {
        await remote.writeEntries(save, remove)
      } catch (e) {
        if (!isNetwork(e)) throw e
        sent = false // เก็บไว้ในเครื่องทั้งชุด แล้วส่งทีละวันเมื่อมีเน็ต
      }
      const dates = new Set(ops.map(dateOf))
      update((c) => {
        c.pending = c.pending.filter((p) => !dates.has(dateOf(p))).concat(sent ? [] : ops)
        for (const e of save) c.entries[e.workDate] = e
        for (const d of remove) delete c.entries[d]
      })
    },

    async getAvatarImage() {
      try {
        const image = await remote.getAvatarImage()
        update((c) => {
          c.avatarImage = image
        })
        return image
      } catch (e) {
        if (isNetwork(e)) return read().avatarImage ?? null
        throw e
      }
    },

    // เปลี่ยนรูปต้องต่อเน็ต เหมือนการแก้โปรไฟล์
    async saveAvatarImage(image) {
      await remote.saveAvatarImage(image)
      update((c) => {
        c.avatarImage = image
      })
    },

    // เก็บลงเครื่องก่อน ส่งสำเร็จค่อยเอาออก · ไม่นับเป็นรายการค้างที่โชว์ผู้ใช้ เพราะไม่ใช่ข้อมูลที่ผู้ใช้กรอก
    async recordVisits(dates) {
      const all = [...new Set([...(read().pendingVisits ?? []), ...dates])]
      update((c) => {
        c.pendingVisits = all
      })
      try {
        await remote.recordVisits(all)
        update((c) => {
          c.pendingVisits = (c.pendingVisits ?? []).filter((d) => !all.includes(d))
        })
      } catch (e) {
        if (!isNetwork(e)) throw e
      }
    },

    async listCheckins() {
      try {
        const fresh = await remote.listCheckins()
        update((c) => {
          c.checkins = fresh
        })
      } catch (e) {
        if (!isNetwork(e)) throw e
      }
      const c = read()
      return [...new Set([...(c.checkins ?? []), ...(c.pendingCheckins ?? [])])]
    },

    // ไม่นับเป็นรายการค้างที่โชว์ผู้ใช้ (บันทึกของวันนั้นนับอยู่แล้ว)
    async checkIn(date) {
      update((c) => {
        c.pendingCheckins = [...new Set([...(c.pendingCheckins ?? []), date])]
      })
      await sendCheckins()
    },

    // อันดับเป็นข้อมูลรวมของหลายคน ไม่เก็บสำเนาที่นี่ (หน้าจอแสดงรายการล่าสุดที่เคยโหลดเอง)
    getMembership: () => remote.getMembership(),
    joinLeaderboard: (name) => remote.joinLeaderboard(name),
    leaveLeaderboard: () => remote.leaveLeaderboard(),
    getRanking: (period) => remote.getRanking(period),

    // ต้องต่อเน็ต (ลบไม่ได้แบบค้างไว้ส่งทีหลัง) · ลบสำเร็จแล้วล้างสำเนาและรายการค้างในเครื่องด้วย
    async deleteAccount(feedback) {
      await remote.deleteAccount(feedback)
      storage.removeItem(key)
      if (typeof window !== 'undefined') window.dispatchEvent(new Event(PENDING_EVENT))
    },

    async flush() {
      for (const op of read().pending) {
        try {
          if (op.kind === 'save') await remote.saveEntry(op.entry)
          else await remote.deleteEntry(op.date)
        } catch (e) {
          if (isNetwork(e)) break // ยังไม่มีเน็ต ไว้ลองใหม่
          throw e
        }
        update((c) => {
          c.pending = c.pending.filter((p) => p !== op && JSON.stringify(p) !== JSON.stringify(op))
        })
      }
      await sendCheckins().catch(() => {}) // แต้มส่งไม่ผ่าน ไม่ให้กระทบการส่งบันทึก
      return read().pending.length
    },

    pendingCount() {
      return read().pending.length
    },
  }
  return repo
}
