import { hours2Of, isWorkedDay } from './pay'
import type { OtEntry } from './types'

/** วันทำงานเป็นแต้มหลัก โอทีเป็นแต้มเสริม (คนโอทีน้อยก็เลื่อนระดับได้) */
export const DAY_POINTS = 10
export const OT_HOUR_POINTS = 2

export const MAX_LEVEL = 100

/** ชื่อเปลี่ยนทุก 10 Level */
export const TITLES = [
  { name: 'เด็กใหม่', from: 1 },
  { name: 'ผ่านโปร', from: 10 },
  { name: 'ตัวจริง', from: 20 },
  { name: 'คนขยัน', from: 30 },
  { name: 'มือเก๋า', from: 40 },
  { name: 'รุ่นพี่', from: 50 },
  { name: 'ตัวท็อป', from: 60 },
  { name: 'ระดับเซียน', from: 70 },
  { name: 'ปรมาจารย์', from: 80 },
  { name: 'ขั้นเทพ', from: 90 },
  { name: 'ตำนาน', from: 100 },
] as const

/**
 * แต้มที่ต้องมีเพื่อถึง Level n: ช่วงแรกเลื่อนเร็ว (วันแรกได้ Lv.2) แล้วค่อย ๆ ห่างขึ้น
 * Lv.10 = 270, Lv.50 = 3,430, Lv.100 = 9,850
 */
export const pointsFor = (level: number): number => Math.round((level - 1) ** 1.5) * 10

export const titleOf = (level: number): string => TITLES.findLast((t) => level >= t.from)!.name

export type Level = {
  level: number // 1–100
  name: string
  points: number
  days: number
  otHours: number
  left: number | null // แต้มที่ขาดถึง Level ถัดไป (null = สูงสุดแล้ว)
  nextTitle: { name: string; from: number } | null
  progress: number // 0–1 ภายใน Level นี้
}

/**
 * นับจากวันที่ลงไว้จริงเท่านั้น: วันที่แอปนับค่าแรงให้เองของคนรายวันไม่ได้แต้ม (ไม่งั้นรายเดือนเสียเปรียบ)
 * วันลาและวันหยุดที่ไม่ได้ไปทำงาน ไม่ได้แต้มแต่ไม่ถูกหัก
 */
export function levelOf(entries: OtEntry[]): Level {
  const worked = entries.filter(isWorkedDay)
  const otHours = worked.reduce((sum, e) => sum + e.hours1 + e.hours15 + hours2Of(e) + e.hours3, 0)
  const points = Math.floor(worked.length * DAY_POINTS + otHours * OT_HOUR_POINTS + 1e-6)
  let level = 1
  while (level < MAX_LEVEL && points >= pointsFor(level + 1)) level++
  const from = pointsFor(level)
  const to = level < MAX_LEVEL ? pointsFor(level + 1) : null
  return {
    level,
    name: titleOf(level),
    points,
    days: worked.length,
    otHours,
    left: to === null ? null : to - points,
    nextTitle: TITLES.find((t) => t.from > level) ?? null,
    progress: to === null ? 1 : (points - from) / (to - from),
  }
}
