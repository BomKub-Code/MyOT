import type { Avatar } from './avatar'
import { parts, type ISODate } from './dates'
import { CHECKIN_POINTS, DAY_POINTS, OT_HOUR_POINTS } from './level'
import { isWorkedDay, totalHours } from './pay'
import type { OtEntry } from './types'

/** OT ที่นับเป็นแต้มอันดับ ไม่เกินวันละกี่ชั่วโมง: กันใส่เลขเกินจริง และไม่ชวนทำงานหนักเพื่อแข่ง (แต้ม Level ไม่จำกัด) */
export const RANK_HOURS_PER_DAY = 4

export type RankPeriod = { year: number; month: number | null } // month = null คือทั้งปี

export type RankRow = {
  place: number
  name: string
  avatar: Avatar
  level: number
  points: number
  otHours: number
  isMe: boolean
}
export type Ranking = { players: number; rows: RankRow[] }
export type Membership = { displayName: string; joinedOn: ISODate }

/** แต้มอันดับของช่วงหนึ่ง · ของจริงคิดในฐานข้อมูล (get_leaderboard) สูตรต้องตรงกัน */
export function rankPoints(entries: OtEntry[], checkins = 0): number {
  const worked = entries.filter(isWorkedDay)
  const hours = worked.reduce((sum, e) => sum + Math.min(RANK_HOURS_PER_DAY, totalHours(e)), 0)
  return Math.floor(worked.length * DAY_POINTS + hours * OT_HOUR_POINTS + checkins * CHECKIN_POINTS + 1e-6)
}

/** วันในช่วงนี้ที่เปิดเผยได้: ตั้งแต่ต้นเดือนที่เข้าร่วม */
export function visibleIn(date: ISODate, p: RankPeriod, joinedOn: ISODate): boolean {
  const prefix = p.month === null ? `${p.year}-` : `${p.year}-${String(p.month).padStart(2, '0')}-`
  return date.startsWith(prefix) && date >= `${joinedOn.slice(0, 7)}-01`
}

export function currentPeriod(span: 'month' | 'year', today: ISODate): RankPeriod {
  const { year, month } = parts(today)
  return { year, month: span === 'month' ? month : null }
}

/** เลื่อนช่วงไปก่อนหน้า/ถัดไป · null = ก่อนเดือนที่เข้าร่วม หรือยังไม่ถึง */
export function shiftPeriod(p: RankPeriod, delta: 1 | -1, joinedOn: ISODate, today: ISODate): RankPeriod | null {
  const index = (x: RankPeriod) => (x.month === null ? x.year : x.year * 12 + x.month - 1)
  const edge = (d: ISODate) => index(p.month === null ? currentPeriod('year', d) : currentPeriod('month', d))
  const i = index(p) + delta
  if (i < edge(joinedOn) || i > edge(today)) return null
  return p.month === null ? { year: i, month: null } : { year: Math.floor(i / 12), month: (i % 12) + 1 }
}

/** ประโยคบอกตำแหน่งของผู้ใช้ */
export function myStanding(r: Ranking, ended: boolean): string {
  const me = r.rows.find((x) => x.isMe)
  if (!me) return ended ? 'ช่วงนั้นคุณไม่มีบันทึกวันทำงาน' : 'ลงวันทำงานก่อน แล้วชื่อคุณจะขึ้นอันดับ'
  if (ended) return `คุณได้อันดับ ${me.place} จาก ${r.players.toLocaleString('en-US')} คน`
  if (r.players === 1) return 'มีคุณคนเดียวอยู่ รอเพื่อนมาเข้าร่วม'
  const above = r.rows.filter((x) => x.points > me.points).at(-1)
  if (!above) return 'คุณนำอยู่ พักบ้างนะ'
  // แถวก่อนหน้าอาจไม่ได้ส่งมา ถ้าอยู่นอก 50 อันดับแรก
  if (above.place < me.place - 1 && r.rows.filter((x) => x.points === above.points).length < me.place - above.place)
    return `คุณอยู่อันดับ ${me.place} จาก ${r.players.toLocaleString('en-US')} คน`
  return `อีก ${(above.points - me.points + 1).toLocaleString('en-US')} แต้มแซง ${above.name}`
}
