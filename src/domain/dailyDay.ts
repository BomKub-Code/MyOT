import type { RateKey } from './rates'
import type { DayStatus, OtEntry } from './types'

/**
 * หน้าบันทึกของคนรายวัน: ถามว่า "วันนี้ไปทำงานแบบไหน" แทนสถานะวัน
 * - work    ทำงานปกติ    → ค่าแรงรายวัน + โอที 1.5 เท่า
 * - holiday ทำงานวันหยุด → ชั่วโมงทำงาน 2 เท่า (แทนค่าแรง) + โอที 3 เท่า
 * - off     หยุด          → ไม่ได้ค่าแรง
 * - leave   ลา            → ไม่ได้ค่าแรง (ปฏิทินแสดงป้าย "ลา")
 * ไม่แยกประเภทวันหยุด (ประจำสัปดาห์/นักขัตฤกษ์) เพราะคิดเงินเหมือนกัน
 * เก็บลงฐานข้อมูลด้วยสถานะเดิม: ทำงานวันหยุด = วันหยุดที่มีชั่วโมง
 */
export type DailyMode = 'work' | 'holiday' | 'off' | 'leave'

export const DAILY_MODE_OPTIONS: { value: DailyMode; label: string }[] = [
  { value: 'work', label: 'ทำงานปกติ' },
  { value: 'holiday', label: 'ทำงานวันหยุด' },
  { value: 'off', label: 'หยุด' },
  { value: 'leave', label: 'ลา' },
]

/** ชั่วโมงทำงานวันหยุดที่ใส่ให้ตอนเลือก "ทำงานวันหยุด" ครั้งแรก (แก้ได้) */
export const HOLIDAY_WORK_HOURS = 8

type Hours = Pick<OtEntry, 'hours1' | 'hours15' | 'hours2' | 'hours3'>

export function dailyModeOf(entry: (Hours & Pick<OtEntry, 'status'>) | null, defaultStatus: DayStatus): DailyMode {
  if (!entry) return defaultStatus === 'work' ? 'work' : 'off'
  if (entry.status === 'leave') return 'leave'
  if ((entry.hours2 ?? 0) > 0) return 'holiday'
  if (entry.status === 'off') {
    const any = entry.hours1 + entry.hours15 + entry.hours3 > 0
    return any ? 'holiday' : 'off'
  }
  return 'work'
}

export function statusOfDailyMode(mode: DailyMode): DayStatus {
  return mode === 'work' ? 'work' : mode === 'leave' ? 'leave' : 'off'
}

/** แปลงชั่วโมงในฟอร์มเป็นชั่วโมงที่บันทึก ตามแบบที่เลือก */
export function dailyHours(mode: DailyMode, h: Required<Hours>): Required<Hours> {
  if (mode === 'off' || mode === 'leave') return { hours1: 0, hours15: 0, hours2: 0, hours3: 0 }
  // ทำงานปกติไม่มีชั่วโมง 2 เท่า (2 เท่า = ทำงานวันหยุด) กันจ่ายค่าแรงซ้อน
  if (mode === 'work') return { ...h, hours2: 0 }
  return h
}

/** แถวเรทที่แสดงตามแบบที่เลือก (showAll = แสดงเรทอื่นด้วย) */
export function dailyRates(mode: DailyMode, h: Hours, showAll: boolean): RateKey[] {
  if (mode === 'off' || mode === 'leave') return []
  const base: RateKey[] = mode === 'work' ? ['hours15'] : ['hours2', 'hours3']
  const all: RateKey[] = mode === 'work' ? ['hours1', 'hours15', 'hours3'] : ['hours1', 'hours15', 'hours2', 'hours3']
  return all.filter((k) => showAll || base.includes(k) || (h[k] ?? 0) > 0)
}

/** จำนวนเรทที่ซ่อนอยู่ (ไว้แสดงปุ่ม "แสดงทุกเรท") */
export function dailyHiddenCount(mode: DailyMode, shown: RateKey[]): number {
  if (mode === 'off' || mode === 'leave') return 0
  return (mode === 'work' ? 3 : 4) - shown.length
}

export function dailyRateHint(key: RateKey, mode: DailyMode): string {
  if (mode === 'holiday') {
    if (key === 'hours2') return 'ชั่วโมงทำงาน'
    if (key === 'hours3') return 'โอทีหลังเลิกงาน'
  }
  if (key === 'hours15') return 'หลังเลิกงาน'
  if (key === 'hours3') return 'โอทีวันหยุด'
  return 'เรทอื่น'
}
