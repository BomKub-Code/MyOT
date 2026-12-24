import { hours2Of, isWorkedDay } from './pay'
import type { OtEntry } from './types'

/** วันทำงานเป็นแต้มหลัก OT เป็นแต้มเสริม (คน OT น้อยก็เลื่อนระดับได้) */
export const DAY_POINTS = 10
export const OT_HOUR_POINTS = 2
/** ตอบว่าวันนี้เป็นยังไง (มีหรือไม่มี OT ได้เท่ากัน) วันละครั้ง */
export const CHECKIN_POINTS = 5

export const MAX_LEVEL = 100

/** ฉายาเปลี่ยนทุก 10 Level · คำว่า "โรงงาน" เปลี่ยนเป็น "ออฟฟิศ" ตามฉากที่ผู้ใช้เลือก (titleFor) */
export const TITLES = [
  { name: 'ไฟยังแรง', caption: 'เดี๋ยวก็รู้', from: 1 },
  { name: 'ไฟเริ่มริบหรี่', caption: 'ใครเปิดพัดลมใส่', from: 10 },
  { name: 'กาแฟแก้วที่สาม', caption: 'ยังไม่เที่ยงเลย', from: 20 },
  { name: 'แพนด้าฝึกหัด', caption: 'ขอบตามาก่อนตัว', from: 30 },
  { name: 'ยิ้มสู้ น้ำตาไหล', caption: 'ไหวครับหัวหน้า', from: 40 },
  { name: 'ร่างอยู่ วิญญาณลา', caption: 'ลาไปตั้งแต่เมื่อวาน', from: 50 },
  { name: 'หลับในมืออาชีพ', caption: 'ลืมตาอยู่นะ แต่หลับ', from: 60 },
  { name: 'บ้านเช่าไว้เก็บของ', caption: 'ตัวจริงอยู่ที่ทำงาน', from: 70 },
  { name: 'เพื่อนซี้ รปภ.', caption: 'เปิดปิดไฟด้วยกันทุกวัน', from: 80 },
  { name: 'เฟอร์นิเจอร์โรงงาน', caption: 'มีเลขครุภัณฑ์แล้ว', from: 90 },
  { name: 'ผีเฝ้าโรงงาน', caption: 'ตอกบัตรทะลุกำแพงได้', from: 100 },
] as const

export type Place = 'factory' | 'office'
export const titleFor = (name: string, place: Place): string => (place === 'office' ? name.replace('โรงงาน', 'ออฟฟิศ') : name)

/**
 * แต้มที่ต้องมีเพื่อถึง Level n: ช่วงแรกเลื่อนเร็ว (วันแรกได้ Lv.2) แล้วค่อย ๆ ห่างขึ้น
 * Lv.10 = 270, Lv.50 = 3,430, Lv.100 = 9,850
 */
export const pointsFor = (level: number): number => Math.round((level - 1) ** 1.5) * 10

export const titleOf = (level: number): string => TITLES.findLast((t) => level >= t.from)!.name

export type Level = {
  level: number // 1–100
  name: string
  caption: string
  points: number
  days: number
  otHours: number
  left: number | null // แต้มที่ขาดถึง Level ถัดไป (null = สูงสุดแล้ว)
  nextTitle: { name: string; from: number } | null
  progress: number // 0–1 ภายใน Level นี้
  hasEntries: boolean // เคยลงอะไรไว้บ้างไหม (รวมวันหยุดและวันลา)
}

/**
 * นับจากวันที่ลงไว้จริงเท่านั้น: วันที่แอปนับค่าแรงให้เองของคนรายวันไม่ได้แต้ม (ไม่งั้นรายเดือนเสียเปรียบ)
 * วันลาและวันหยุดที่ไม่ได้ไปทำงาน ไม่ได้แต้มแต่ไม่ถูกหัก
 */
export function levelOf(entries: OtEntry[], checkins = 0): Level {
  const worked = entries.filter(isWorkedDay)
  const otHours = worked.reduce((sum, e) => sum + e.hours1 + e.hours15 + hours2Of(e) + e.hours3, 0)
  const points = Math.floor(worked.length * DAY_POINTS + otHours * OT_HOUR_POINTS + checkins * CHECKIN_POINTS + 1e-6)
  let level = 1
  while (level < MAX_LEVEL && points >= pointsFor(level + 1)) level++
  const from = pointsFor(level)
  const to = level < MAX_LEVEL ? pointsFor(level + 1) : null
  return {
    level,
    name: titleOf(level),
    caption: TITLES.findLast((t) => level >= t.from)!.caption,
    points,
    days: worked.length,
    otHours,
    left: to === null ? null : to - points,
    nextTitle: TITLES.find((t) => t.from > level) ?? null,
    progress: to === null ? 1 : (points - from) / (to - from),
    hasEntries: entries.length > 0,
  }
}
