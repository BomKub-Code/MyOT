import { addDays, type ISODate } from './dates'

/** ย้อนดูสถิติการเข้าแอปได้กี่วัน (พอสำหรับนับต่อเนื่องเกิน 1 ปี) */
export const VISIT_HISTORY_DAYS = 400

/**
 * สถิติการเข้าแอป: เข้าต่อเนื่องกี่วัน (นับถึงวันนี้) และเดือนนี้เข้ากี่วัน
 * วันนี้นับเสมอ เพราะผู้ใช้เปิดแอปอยู่ ถึงจะยังส่งขึ้นระบบไม่ได้
 */
export function visitStats(dates: ISODate[], today: ISODate): { streak: number; month: number } {
  const days = new Set([...dates.filter((d) => d <= today), today])
  let streak = 0
  for (let d = today; days.has(d); d = addDays(d, -1)) streak++
  const month = [...days].filter((d) => d.slice(0, 7) === today.slice(0, 7)).length
  return { streak, month }
}
