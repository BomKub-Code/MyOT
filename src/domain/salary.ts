import { addDays, type ISODate } from './dates'
import { cycleFor, hourlyRate, type PayCycle } from './pay'
import type { CutoffOverrides, PayType, Profile, SalaryChange } from './types'

/**
 * เงินเดือนตามช่วงเวลา
 * - profile.salary = เงินเดือนตั้งต้น (ใช้กับทุกรอบก่อนการเปลี่ยนครั้งแรก)
 * - profile.salaryChanges = เงินเดือนใหม่ที่ "ใช้ตั้งแต่" วันเริ่มรอบหนึ่ง
 * ทั้งรอบใช้เงินเดือนค่าเดียว: นับตามการเปลี่ยนล่าสุดที่เริ่มไม่เกินวันสิ้นรอบ
 */

/** ใส่เงินเดือนแล้วหรือยัง · ยังไม่ใส่เก็บเป็น 0 (ใส่จริงต้องมากกว่า 0 เสมอ) แอปจะแสดงเฉพาะชั่วโมง */
export const hasWage = (p: Pick<Profile, 'salary' | 'salaryChanges'>): boolean =>
  p.salary > 0 || (p.salaryChanges ?? []).some((c) => c.salary > 0)

/** ลบเรื่องเงินออกจากโปรไฟล์ (รายได้อื่นอยู่คนละตาราง ต้องลบคู่กัน) · รอบงานและชั่วโมงไม่เปลี่ยน */
export const removeWage = (p: Profile): Profile => ({ ...p, salary: 0, salaryChanges: [], deductions: [] })

const sorted = (changes: SalaryChange[] = []) => [...changes].sort((a, b) => a.from.localeCompare(b.from))

/** เงินเดือนที่มีผล ณ วันที่ date (ไม่สนรอบ) */
function salaryAt(profile: Profile, date: ISODate): number {
  let salary = profile.salary
  for (const c of sorted(profile.salaryChanges)) {
    if (c.from > date) break
    salary = c.salary
  }
  return salary
}

export function salaryForCycle(profile: Profile, cycle: Pick<PayCycle, 'end'>): number {
  return salaryAt(profile, cycle.end)
}

/** เงินเดือนของรอบที่ date อยู่ (ใช้คิดเงิน OT ของวันนั้น) */
export function salaryForDate(profile: Profile, date: ISODate): number {
  return salaryForCycle(profile, cycleFor(date, profile.cutoffDay, profile.cutoffOverrides))
}

/** ค่าแรงต่อชั่วโมงของวันที่ date (ใช้คิดเงิน OT ของวันนั้น) */
export function hourlyRateForDate(profile: Profile, date: ISODate): number {
  return hourlyRate(salaryForDate(profile, date), profile.payType)
}

/**
 * เปลี่ยนแบบการจ่าย (รายเดือน ↔ รายวัน)
 * ตัวเลขเก่าเป็นคนละหน่วยกับแบบใหม่ จึงใช้ค่าใหม่กับทุกรอบและล้างประวัติ
 */
export function setPayType(profile: Profile, payType: PayType, salary: number): Profile {
  return { ...profile, payType, salary, salaryChanges: [] }
}

/** ตัดรายการที่ไม่ได้เปลี่ยนค่าจริง (เท่ากับเงินเดือนก่อนหน้า) และเรียงตามวัน */
function normalize(salary: number, changes: SalaryChange[]): SalaryChange[] {
  const out: SalaryChange[] = []
  let current = salary
  for (const c of sorted(changes)) {
    if (c.salary === current) continue
    out.push(c)
    current = c.salary
  }
  return out
}

/**
 * ตั้งเงินเดือนใหม่
 * - from = null: แก้ทุกรอบ (เช่น ใส่ผิดตอนแรก) ประวัติเดิมถูกล้าง
 * - from = วันเริ่มรอบ: ใช้ตั้งแต่รอบนั้น การเปลี่ยนในรอบหลังจากนั้นยังอยู่
 */
export function setSalary(profile: Profile, salary: number, from: ISODate | null): Profile {
  if (from === null) return { ...profile, salary, salaryChanges: [] }
  const others = (profile.salaryChanges ?? []).filter((c) => c.from !== from)
  return { ...profile, salaryChanges: normalize(profile.salary, [...others, { from, salary }]) }
}

/** ลบการเปลี่ยนเงินเดือนหนึ่งรายการ (รอบนั้นจะกลับไปใช้เงินเดือนก่อนหน้า) */
export function removeSalaryChange(profile: Profile, from: ISODate): Profile {
  const rest = (profile.salaryChanges ?? []).filter((c) => c.from !== from)
  return { ...profile, salaryChanges: normalize(profile.salary, rest) }
}

/** ประวัติเงินเดือน ล่าสุดก่อน (from = null คือค่าตั้งต้น) */
export function salaryHistory(profile: Profile): { from: ISODate | null; salary: number }[] {
  return [{ from: null, salary: profile.salary }, ...sorted(profile.salaryChanges)].reverse()
}

/**
 * รอบที่เลือกเป็น "ใช้ตั้งแต่" ได้: ย้อนหลัง back รอบ ถึงล่วงหน้า ahead รอบ เรียงจากใหม่ไปเก่า
 * เมื่อวันตัดรอบเปลี่ยน วันเริ่มรอบจะคิดจากวันตัดรอบปัจจุบัน
 */
export function selectableCycles(
  today: ISODate,
  cutoffDay: number | null,
  back = 12,
  ahead = 1,
  overrides?: CutoffOverrides,
): PayCycle[] {
  let c = cycleFor(today, cutoffDay, overrides)
  for (let i = 0; i < ahead; i++) c = cycleFor(addDays(c.end, 1), cutoffDay, overrides)
  const out: PayCycle[] = []
  for (let i = 0; i <= back + ahead; i++) {
    out.push(c)
    c = cycleFor(addDays(c.start, -1), cutoffDay, overrides)
  }
  return out
}
