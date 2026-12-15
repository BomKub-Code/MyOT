import type { IncomeItem, OtEntry, Profile } from '../domain/types'
import type { Repo } from './repo'

type Store = { profile: Profile | null; items: IncomeItem[]; entries: Record<string, OtEntry>; visits?: string[]; avatarImage?: string | null }

/** เก็บข้อมูลใน localStorage ของเบราว์เซอร์ ใช้ในโหมดทดลอง */
export function createLocalRepo(userId: string): Repo {
  const key = `myot:data:${userId}`
  const read = (): Store => {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as Store) : { profile: null, items: [], entries: {} }
  }
  const write = (s: Store) => localStorage.setItem(key, JSON.stringify(s))
  const update = (fn: (s: Store) => void) => {
    const s = read()
    fn(s)
    write(s)
  }

  return {
    async getProfile() {
      return read().profile
    },
    async saveProfile(p) {
      update((s) => {
        s.profile = p
      })
    },
    async listIncomeItems() {
      return [...read().items].sort((a, b) => a.sortOrder - b.sortOrder)
    },
    async replaceIncomeItems(items) {
      update((s) => {
        s.items = items
      })
    },
    async listEntries(start, end) {
      return Object.values(read().entries)
        .filter((e) => e.workDate >= start && e.workDate <= end)
        .sort((a, b) => a.workDate.localeCompare(b.workDate))
    },
    async getEntry(date) {
      return read().entries[date] ?? null
    },
    async saveEntry(e) {
      update((s) => {
        s.entries[e.workDate] = e
      })
    },
    async deleteEntry(date) {
      update((s) => {
        delete s.entries[date]
      })
    },
    async getAvatarImage() {
      return read().avatarImage ?? null
    },
    async saveAvatarImage(image) {
      update((s) => {
        s.avatarImage = image
      })
    },
    async recordVisits(dates) {
      update((s) => {
        s.visits = [...new Set([...(s.visits ?? []), ...dates])].sort()
      })
    },
    // โหมดทดลอง: ลบข้อมูลในเครื่อง (ไม่มีที่ส่งแบบสอบถาม)
    async deleteAccount() {
      localStorage.removeItem(key)
    },
  }
}
