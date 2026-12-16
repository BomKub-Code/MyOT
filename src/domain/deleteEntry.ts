import type { ISODate } from './dates'
import { defaultStatusFor, firstRecordDate, getsDailyWage, isPaidLeave } from './pay'
import { hasWage } from './salary'
import type { OtEntry, Profile } from './types'

/**
 * ผลที่ผู้ใช้อาจไม่คาดคิดเมื่อลบบันทึกของวันหนึ่ง (null = ไม่มีอะไรพิเศษ)
 * - locked: วันก่อนรอบที่เริ่มใช้แอป ลบแล้วลงใหม่ไม่ได้
 * - countsAsWork: รายวัน วันที่เคยลงว่าไม่ได้ค่าแรงปกติ จะกลับไปนับเป็นวันทำงานที่ยังไม่บันทึก
 * - losesWage: รายวัน วันที่ได้ค่าแรงเพราะบันทึกเอง จะไม่ได้นับค่าแรงอีก
 */
export type DeleteEffect = 'locked' | 'countsAsWork' | 'losesWage' | null

export function deleteEffect(profile: Profile, entry: OtEntry): DeleteEffect {
  const date: ISODate = entry.workDate
  const from = firstRecordDate(profile)
  if (from && date < from) return 'locked'
  if (profile.payType !== 'daily' || !hasWage(profile)) return null
  const assumed = defaultStatusFor(date, profile.workWeek) === 'work' && (!profile.startedOn || date >= profile.startedOn)
  const paid = getsDailyWage(entry) || isPaidLeave(entry, 'daily')
  if (assumed && !paid) return 'countsAsWork'
  if (!assumed && paid) return 'losesWage'
  return null
}
