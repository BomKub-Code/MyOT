import { parts, todayISO, type ISODate } from './dates'

/**
 * ข้อมูลผู้ใช้หลังสมัคร
 * - ชื่อที่อยากให้เรียก: บังคับ ใช้ทักทาย
 * - อายุ: ไม่บังคับ ถามเป็นอายุ (ง่ายกว่าวันเกิด) แต่เก็บเป็นปีเกิด ค.ศ. เพื่อให้อายุขึ้นเองทุกปี
 *   (คลาดได้ไม่เกิน 1 ปี ตามว่าวันเกิดผ่านไปหรือยัง)
 */
export const NAME_MAX = 30
export const AGE_MIN = 15
export const AGE_MAX = 80

export function cleanName(input: string): string | null {
  const name = input.trim().replace(/\s+/g, ' ')
  return name.length >= 1 && name.length <= NAME_MAX ? name : null
}

/** '' = ไม่ระบุ (null) · ตัวเลขนอกช่วงหรือพิมพ์ผิด = undefined */
export function parseAge(input: string): number | null | undefined {
  const s = input.trim()
  if (s === '') return null
  if (!/^\d{1,3}$/.test(s)) return undefined
  const age = Number(s)
  return age >= AGE_MIN && age <= AGE_MAX ? age : undefined
}

export const birthYearFromAge = (age: number, today: ISODate = todayISO()) => parts(today).year - age
export const ageFromBirthYear = (year: number, today: ISODate = todayISO()) => parts(today).year - year
