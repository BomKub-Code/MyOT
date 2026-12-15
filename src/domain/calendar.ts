import { lastDayOfMonth, makeISO, parts, type ISODate } from './dates'
import { defaultStatusFor } from './pay'
import type { OtEntry, WorkWeek } from './types'

/** ตารางเดือน เริ่มวันอาทิตย์: null = ช่องว่างก่อนวันที่ 1 */
export function monthGrid(year: number, month: number): (ISODate | null)[] {
  const first = makeISO(year, month, 1)
  const blanks = parts(first).weekday
  const days = lastDayOfMonth(year, month)
  const cells: (ISODate | null)[] = Array(blanks).fill(null)
  for (let d = 1; d <= days; d++) cells.push(makeISO(year, month, d))
  return cells
}

export function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const idx = year * 12 + (month - 1) + delta
  return { year: Math.floor(idx / 12), month: (idx % 12) + 1 }
}

/** "2026-12" ↔ { year, month } */
export function parseYearMonth(s: string | null): { year: number; month: number } | null {
  const m = s?.match(/^(\d{4})-(\d{2})$/)
  if (!m) return null
  const month = Number(m[2])
  return month >= 1 && month <= 12 ? { year: Number(m[1]), month } : null
}
export const formatYearMonth = (year: number, month: number) => `${year}-${String(month).padStart(2, '0')}`

/**
 * todo = วันทำงานที่ยังไม่ได้ลง · rest = ไม่ต้องลง (วันหยุดปกติ หรือก่อนวันที่เริ่มใช้แอป) แต่แตะเพื่อลงได้
 * before = ก่อนรอบที่เริ่มใช้แอป (ลงข้อมูลไม่ได้)
 */
export type DayKind = 'recorded' | 'leave' | 'todo' | 'rest' | 'future' | 'before'

export type DayCell = {
  date: ISODate
  day: number
  kind: DayKind
  isToday: boolean
  dots: { r15: boolean; r1: boolean; r2: boolean; r3: boolean }
  tag: 'ลา' | 'ตัดรอบ' | 'เงินเข้า' | null
  label: string // สำหรับโปรแกรมอ่านหน้าจอ
}

export function dayCell(
  date: ISODate,
  entry: OtEntry | undefined,
  ctx: { today: ISODate; cutoffDates: Set<ISODate>; paydays: Set<ISODate>; recordFrom?: ISODate | null; workWeek?: WorkWeek; startedOn?: ISODate },
): DayCell {
  const { day } = parts(date)
  const isToday = date === ctx.today
  const rest = defaultStatusFor(date, ctx.workWeek) === 'off' || (!!ctx.startedOn && date < ctx.startedOn)
  const kind: DayKind = entry ? (entry.status === 'leave' ? 'leave' : 'recorded') : date > ctx.today ? 'future' : ctx.recordFrom && date < ctx.recordFrom ? 'before' : rest ? 'rest' : 'todo'
  const dots = {
    r15: kind === 'recorded' && !!entry && entry.hours15 > 0,
    r1: kind === 'recorded' && !!entry && entry.hours1 > 0,
    r2: kind === 'recorded' && !!entry && (entry.hours2 ?? 0) > 0,
    r3: kind === 'recorded' && !!entry && entry.hours3 > 0,
  }
  const tag = kind === 'leave' ? 'ลา' : ctx.cutoffDates.has(date) ? 'ตัดรอบ' : ctx.paydays.has(date) ? 'เงินเข้า' : null

  const rates = [dots.r1 && '1 เท่า', dots.r15 && '1.5 เท่า', dots.r2 && '2 เท่า', dots.r3 && '3 เท่า'].filter(Boolean).join(' ')
  const state =
    kind === 'leave' ? 'ลา' : kind === 'recorded' ? (rates ? `บันทึกแล้ว โอที ${rates}` : 'บันทึกแล้ว ไม่มีโอที') : kind === 'future' ? 'ยังไม่ถึง' : kind === 'before' ? 'ก่อนเริ่มใช้งาน' : kind === 'rest' ? 'ไม่ต้องลง' : 'ยังไม่ได้ลง'
  const extra = [isToday && 'วันนี้', tag === 'ตัดรอบ' && 'วันตัดรอบ', ctx.paydays.has(date) && 'วันเงินเข้า'].filter(Boolean).join(' ')
  return { date, day, kind, isToday, dots, tag, label: `${day} ${state}${extra ? ` ${extra}` : ''}` }
}
