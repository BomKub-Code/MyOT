import { lastDayOfMonth, makeISO, parts, todayISO, type ISODate } from './dates'

/**
 * ข้อมูลผู้ใช้หลังสมัคร
 * - ชื่อที่อยากให้เรียก: บังคับ ใช้ทักทาย
 * - วันเกิด: ไม่บังคับ แอปคิดอายุให้ · ผู้ใช้เก่าที่เคยใส่อายุไว้มีแค่ปีเกิด ค.ศ.
 */
export const NAME_MAX = 30
export const AGE_MIN = 15
export const AGE_MAX = 80

export function cleanName(input: string): string | null {
  const name = input.trim().replace(/\s+/g, ' ')
  return name.length >= 1 && name.length <= NAME_MAX ? name : null
}

/** วันเกิดจากช่องเลือก 3 ช่อง (ปี ค.ศ.) · ว่างหมด = null · เลือกแค่ปีได้ · ผิดหรือไม่ครบ = ข้อความบอก */
export type BirthInput = { day: number | null; month: number | null; year: number | null }
export function parseBirth({ day, month, year }: BirthInput): { birthDate: ISODate | null; birthYear: number | null } | { error: string } {
  if (!day && !month) return { birthDate: null, birthYear: year }
  if (!day || !month || !year) return { error: 'เลือกวัน เดือน ปีให้ครบ หรือเว้นว่างไว้' }
  if (day > lastDayOfMonth(year, month)) return { error: `เดือนนี้ไม่มีวันที่ ${day}` }
  return { birthDate: makeISO(year, month, day), birthYear: year }
}

/** อายุเต็มปี · รู้แค่ปีเกิด = ประมาณจากปี */
export function ageOf(p: { birthDate?: ISODate | null; birthYear?: number | null }, today: ISODate = todayISO()): number | null {
  if (!p.birthDate) return p.birthYear ? ageFromBirthYear(p.birthYear, today) : null
  const age = parts(today).year - parts(p.birthDate).year
  return today.slice(5) < p.birthDate.slice(5) ? age - 1 : age
}

export const ageFromBirthYear = (year: number, today: ISODate = todayISO()) => parts(today).year - year

/** เพศ (ไม่บังคับ) · null = ไม่ระบุ ใช้ดูภาพรวมผู้ใช้เท่านั้น ไม่มีผลกับการคิดเงินหรือหน้าจอ */
export const GENDERS = [
  { value: 'male', label: 'ชาย' },
  { value: 'female', label: 'หญิง' },
  { value: 'other', label: 'อื่น ๆ' },
] as const
export type Gender = (typeof GENDERS)[number]['value']

/** ค่าจากฐานข้อมูล: ไม่รู้จัก = ไม่ระบุ */
export const parseGender = (v: unknown): Gender | null => GENDERS.find((g) => g.value === v)?.value ?? null
export const genderLabel = (g: Gender | null | undefined): string => GENDERS.find((x) => x.value === g)?.label ?? 'ไม่ระบุ'
