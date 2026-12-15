import { parts, type ISODate } from './dates'
import { totalHours } from './pay'
import type { OtEntry } from './types'

/** ช่วงเวลาของฉากและคำทักทาย ตามเวลาเครื่อง */
export type Daypart = 'morning' | 'afternoon' | 'evening' | 'night'
export function daypartOf(hour: number): Daypart {
  if (hour >= 5 && hour < 12) return 'morning'
  if (hour >= 12 && hour < 17) return 'afternoon'
  if (hour >= 17 && hour < 21) return 'evening'
  return 'night'
}

/** OT ตั้งแต่กี่ชั่วโมงขึ้นไปถือว่าวันนี้หนัก */
const HEAVY_HOURS = 4

/** คำทักทาย: เรื่องสำคัญกว่ามาก่อน (เงินออก → วันนี้หนัก → ลา → ไม่มี OT → วันศุกร์ → ตามเวลา) */
export function greeting(o: { name: string; hour: number; today: ISODate; entry?: OtEntry | null; isPayday?: boolean; isNew?: boolean }): string {
  const { entry } = o
  if (o.isNew) return `ยินดีต้อนรับ คุณ${o.name}`
  if (o.isPayday) return 'เงินออกแล้ว คุ้มค่าเหนื่อย'
  if (entry && totalHours(entry) >= HEAVY_HOURS) return 'วันนี้หนักเลย พักก่อนนะ'
  if (entry?.status === 'leave') return 'พักให้เต็มที่นะ'
  if (entry?.status === 'work' && totalHours(entry) === 0) return 'วันนี้ได้กลับเร็ว'
  if (parts(o.today).weekday === 5) return 'รอดมาถึงวันศุกร์แล้ว'
  switch (daypartOf(o.hour)) {
    case 'morning':
      return `อรุณสวัสดิ์ คุณ${o.name}`
    case 'afternoon':
      return 'อีกนิดเดียวก็เลิกงานแล้ว'
    case 'evening':
      return `เหนื่อยไหม คุณ${o.name}`
    case 'night':
      return 'ดึกแล้ว พักบ้างนะ'
  }
}
