import { entryOtAmount, formatDuration, getsDailyWage } from './pay'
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
