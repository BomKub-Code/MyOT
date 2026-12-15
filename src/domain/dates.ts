// วันที่ในแอปเก็บเป็นสตริง YYYY-MM-DD เสมอ และคำนวณด้วย UTC เพื่อไม่ให้เพี้ยนตามเขตเวลา

export type ISODate = string

const DAY_MS = 86_400_000

export function toISO(d: Date): ISODate {
  return d.toISOString().slice(0, 10)
}

export function fromISO(s: ISODate): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}

/** วันนี้ตามเวลาเครื่องผู้ใช้ */
export function todayISO(now = new Date()): ISODate {
  return toISO(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())))
}

export function addDays(s: ISODate, n: number): ISODate {
  return toISO(new Date(fromISO(s).getTime() + n * DAY_MS))
}

export function daysBetween(from: ISODate, to: ISODate): number {
  return Math.round((fromISO(to).getTime() - fromISO(from).getTime()) / DAY_MS)
}

/** เดือนเป็น 1–12 */
export function lastDayOfMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

export function makeISO(year: number, month: number, day: number): ISODate {
  return toISO(new Date(Date.UTC(year, month - 1, day)))
}

export function parts(s: ISODate) {
  const d = fromISO(s)
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(), weekday: d.getUTCDay() }
}

const WEEKDAYS = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์']
export const WEEKDAYS_SHORT = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส']
export const MONTHS_SHORT = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.']
const MONTHS_LONG = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม']

const be = (year: number) => year + 543

/** "ศุกร์ 18 ธ.ค. 2569" */
export function formatThaiDate(s: ISODate): string {
  const p = parts(s)
  return `${WEEKDAYS[p.weekday]} ${p.day} ${MONTHS_SHORT[p.month - 1]} ${be(p.year)}`
}

/** "18 ธ.ค." */
export function formatDayMonth(s: ISODate): string {
  const p = parts(s)
  return `${p.day} ${MONTHS_SHORT[p.month - 1]}`
}

/** "ธันวาคม 2569" */
export function formatMonthYear(year: number, month: number): string {
  return `${MONTHS_LONG[month - 1]} ${be(year)}`
}

export function isISODate(s: string | undefined): s is ISODate {
  return !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && toISO(fromISO(s)) === s
}
