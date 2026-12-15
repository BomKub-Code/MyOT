import { addDays, type ISODate } from './dates'
import { defaultStatusFor, entryOtAmount, formatDuration, getsDailyWage } from './pay'
import { hourlyRateForDate, salaryForDate } from './salary'
import type { OtEntry, Profile } from './types'

/** คำทักทายตามเวลาเครื่อง (กะดึกหลังเที่ยงคืนใช้ "สวัสดี" เฉย ๆ) */
export function greeting(hour: number): string {
  if (hour < 5) return 'สวัสดี'
  if (hour < 12) return 'สวัสดีตอนเช้า'
  if (hour < 16) return 'สวัสดีตอนบ่าย'
  if (hour < 19) return 'สวัสดีตอนเย็น'
  return 'สวัสดีตอนค่ำ'
}

/** done = ลงแล้ว, leave = ลงว่าลา, todo = วันทำงานที่ยังไม่ได้ลง, off = วันหยุด หรือก่อนเริ่มใช้แอป (ไม่ต้องลง) */
export type RecentDay = { date: ISODate; kind: 'done' | 'leave' | 'todo' | 'off' }

/** 7 วันก่อนวันนี้ (วันนี้มีการ์ดของตัวเองแล้ว) เรียงจากเก่าไปใหม่ */
export function recentDays(profile: Pick<Profile, 'workWeek' | 'startedOn'>, entries: OtEntry[], today: ISODate): RecentDay[] {
  const byDate = new Map(entries.map((e) => [e.workDate, e]))
  return [7, 6, 5, 4, 3, 2, 1].map((n) => {
    const date = addDays(today, -n)
    const entry = byDate.get(date)
    if (entry) return { date, kind: entry.status === 'leave' ? 'leave' : 'done' }
    const started = !profile.startedOn || date >= profile.startedOn
    return { date, kind: started && defaultStatusFor(date, profile.workWeek) === 'work' ? 'todo' : 'off' }
  })
}

/** ข้อความสั้นของบันทึกวันหนึ่ง เช่น "โอที 2 ชม." และเงินของวันนั้น (0 = ไม่ต้องแสดง) */
export function daySummary(profile: Profile, e: OtEntry): { text: string; amount: number } {
  const h2 = e.hours2 ?? 0
  const hours = e.hours1 + e.hours15 + h2 + e.hours3
  const wage = profile.payType === 'daily' && getsDailyWage(e) ? salaryForDate(profile, e.workDate) : 0
  const amount = wage + entryOtAmount(e, hourlyRateForDate(profile, e.workDate))
  if (e.status === 'leave') return { text: 'ลา', amount: 0 }
  if (hours === 0) return { text: e.status === 'off' ? 'วันหยุด' : 'ไปทำงาน ไม่มีโอที', amount }
  const holiday = e.status === 'off' || h2 > 0
  return { text: `${holiday ? 'ทำงานวันหยุด' : 'โอที'} ${formatDuration(hours)}`, amount }
}
