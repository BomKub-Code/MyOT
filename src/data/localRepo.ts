import { parseAvatar } from '../domain/avatar'
import { todayISO } from '../domain/dates'
import { rankPoints, visibleIn, type Membership } from '../domain/leaderboard'
import { levelOf } from '../domain/level'
import { totalHours } from '../domain/pay'
import type { IncomeItem, OtEntry, Profile } from '../domain/types'
import type { Repo } from './repo'

type Store = { profile: Profile | null; items: IncomeItem[]; entries: Record<string, OtEntry>; visits?: string[]; checkins?: string[]; avatarImage?: string | null; member?: Membership | null }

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
    async writeEntries(save, remove = []) {
      update((s) => {
        for (const e of save) s.entries[e.workDate] = e
        for (const d of remove) delete s.entries[d]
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
    async listCheckins() {
      return read().checkins ?? []
    },
    async checkIn(date) {
      update((s) => {
        s.checkins = [...new Set([...(s.checkins ?? []), date])].sort()
      })
    },
    async getMembership() {
      return read().member ?? null
    },
    async joinLeaderboard(displayName) {
      const member = { displayName, joinedOn: read().member?.joinedOn ?? todayISO() }
      update((s) => {
        s.member = member
      })
      return member
    },
    async leaveLeaderboard() {
      update((s) => {
        s.member = null
      })
    },
    // โหมดทดลองมีคนเดียว: อันดับจึงมีแค่ตัวเอง (ของจริงรวมในฐานข้อมูล)
    async getRanking(period) {
      const { member, entries, profile, checkins = [] } = read()
      const all = Object.values(entries).filter((e) => e.workDate <= todayISO())
      const mine = member ? all.filter((e) => visibleIn(e.workDate, period, member.joinedOn)) : []
      const points = rankPoints(mine, member ? checkins.filter((d) => d <= todayISO() && visibleIn(d, period, member.joinedOn)).length : 0)
      if (!member || points === 0) return { players: 0, rows: [] }
      const avatar = parseAvatar(profile?.avatar)
      return {
        players: 1,
        rows: [{
          place: 1, name: member.displayName, avatar: { ...avatar, kind: avatar.kind === 'face' ? 'face' : 'letter' }, level: levelOf(all, checkins.length).level,
          points, otHours: mine.reduce((h, e) => h + totalHours(e), 0), isMe: true,
        }],
      }
    },
    // โหมดทดลอง: ลบข้อมูลในเครื่อง (ไม่มีที่ส่งแบบสอบถาม)
    async deleteAccount() {
      localStorage.removeItem(key)
    },
  }
}
