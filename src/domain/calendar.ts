import { addDays, formatDayMonth, lastDayOfMonth, makeISO, parts, type ISODate } from './dates'
import { defaultStatusFor, formatDuration, splitHours, totalHours } from './pay'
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
 * before = ก่อนวันที่ลงย้อนหลังได้ · future = ไกลกว่าที่ลงล่วงหน้าได้ (ลงข้อมูลไม่ได้ทั้งคู่)
 * ahead = ยังไม่ถึง แต่ลงล่วงหน้าได้ · planned = ลงล่วงหน้าไว้แล้ว ยังไม่นับเงินและ Level
 */
export type DayKind = 'recorded' | 'leave' | 'todo' | 'rest' | 'ahead' | 'planned' | 'future' | 'before'

export type DayCell = {
  date: ISODate
  day: number
  kind: DayKind
  isToday: boolean
  hours: number // ชั่วโมงทั้งหมดของวัน
  heat: 0 | 1 | 2 | 3 // ความเข้มของช่อง: ไม่มี OT / ≤ 2 / ≤ 4 / มากกว่า 4 ชม.
  tag: string | null // ข้อความเล็กในช่อง สิ่งที่ผู้ใช้ลงมาก่อนวันตัดรอบและวันเงินเข้า
  label: string // สำหรับโปรแกรมอ่านหน้าจอ
}

export function dayCell(
  date: ISODate,
  entry: OtEntry | undefined,
  ctx: { today: ISODate; cutoffDates: Set<ISODate>; paydays: Set<ISODate>; recordFrom?: ISODate | null; recordTo?: ISODate; workWeek?: WorkWeek; startedOn?: ISODate },
): DayCell {
  const { day } = parts(date)
  const isToday = date === ctx.today
  const rest = defaultStatusFor(date, ctx.workWeek) === 'off' || (!!ctx.startedOn && date < ctx.startedOn)
  const upcoming = date > ctx.today
  const kind: DayKind = entry ? (upcoming ? 'planned' : entry.status === 'leave' ? 'leave' : 'recorded') : upcoming ? (ctx.recordTo && date <= ctx.recordTo ? 'ahead' : 'future') : ctx.recordFrom && date < ctx.recordFrom ? 'before' : rest ? 'rest' : 'todo'
  const hours = entry ? totalHours(entry) : 0 // วันลาได้ 0 เสมอ
  const tag =
    entry?.status === 'leave' ? 'ลา'
    : hours > 0 ? shortHours(hours)
    : entry?.status === 'off' ? 'หยุด'
    : ctx.cutoffDates.has(date) ? 'ตัดรอบ'
    : ctx.paydays.has(date) ? 'เงินเข้า'
    : isToday && !entry ? 'วันนี้'
    : null

  const state =
    entry?.status === 'leave' ? 'ลา'
    : entry ? (hours > 0 ? `${entry.status === 'off' ? 'ทำงานวันหยุด' : 'OT'} ${formatDuration(hours)}` : entry.status === 'off' ? 'หยุด' : 'ไปทำงาน ไม่มี OT')
    : kind === 'ahead' ? 'ยังไม่ถึง ลงล่วงหน้าได้'
    : kind === 'future' ? 'ยังไม่ถึง'
    : kind === 'before' ? 'ก่อนเริ่มใช้งาน'
    : kind === 'rest' ? 'ไม่ต้องลง'
    : 'ยังไม่ได้ลง'
  const extra = [kind === 'planned' && 'ลงล่วงหน้า', isToday && 'วันนี้', ctx.cutoffDates.has(date) && 'วันตัดรอบ', ctx.paydays.has(date) && 'วันเงินเข้า'].filter(Boolean).join(' ')
  return { date, day, kind, isToday, hours, heat: kind === 'planned' ? 0 : heatOf(hours), tag, label: `${day} ${state}${extra ? ` ${extra}` : ''}` }
}

export const heatOf = (hours: number): 0 | 1 | 2 | 3 => (hours <= 0 ? 0 : hours <= 2 ? 1 : hours <= 4 ? 2 : 3)

/** 2 → "2 ชม." · 1.5 → "1:30" (ช่องปฏิทินแคบ) */
const shortHours = (h: number): string => {
  const { h: hh, m } = splitHours(h)
  return m === 0 ? `${hh} ชม.` : `${hh}:${String(m).padStart(2, '0')}`
}

/** วันที่เลือกไว้หลายวัน เป็นข้อความสั้น: "16–18, 21–25 ธ.ค., 4 ม.ค." · กระจายมากเกินไป = บอกแค่วันแรกถึงวันสุดท้าย */
export function daysText(dates: ISODate[]): string {
  const runs: [ISODate, ISODate][] = []
  for (const d of [...dates].sort()) {
    const last = runs.at(-1)
    if (last && addDays(last[1], 1) === d && parts(d).month === parts(last[1]).month) last[1] = d
    else runs.push([d, d])
  }
  if (runs.length === 0) return ''
  if (runs.length > 5) return `${formatDayMonth(runs[0][0])} ถึง ${formatDayMonth(runs.at(-1)![1])}`
  return runs
    .map(([a, b], i) => {
      const days = a === b ? `${parts(a).day}` : `${parts(a).day}–${parts(b).day}`
      const next = runs[i + 1]
      const sameMonth = next && next[0].slice(0, 7) === b.slice(0, 7) // เดือนเดียวกันต่อ ๆ กัน เขียนชื่อเดือนครั้งเดียว
      return sameMonth ? days : days + formatDayMonth(b).slice(String(parts(b).day).length)
    })
    .join(', ')
}
