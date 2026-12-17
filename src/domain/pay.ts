import { addDays, daysBetween, lastDayOfMonth, makeISO, parts, type ISODate } from './dates'
import { deductionRows, deductionsForCycle, type DeductionRow } from './deductions'
import { salaryForCycle } from './salary'
import type { CutoffOverrides, IncomeItem, OtEntry, PayType, Profile, WorkWeek } from './types'

/** เรท OT ตามกฎหมายแรงงาน */
export const OT_RATES = { hours15: 1.5, hours1: 1, hours2: 2, hours3: 3 } as const

/**
 * ค่าแรงต่อชั่วโมง
 * - รายเดือน: เงินเดือน ÷ 30 วัน ÷ 8 ชม.
 * - รายวัน: ค่าแรงต่อวัน ÷ 8 ชม.
 */
export function hourlyRate(salary: number, payType: PayType = 'monthly'): number {
  return payType === 'daily' ? salary / 8 : salary / 30 / 8
}

/** ชั่วโมงเรท 2 เท่า (ข้อมูลเก่าไม่มีช่องนี้ = 0) */
export const hours2Of = (e: Pick<OtEntry, 'hours2'>): number => e.hours2 ?? 0

export function entryOtAmount(entry: Pick<OtEntry, 'status' | 'hours15' | 'hours1' | 'hours2' | 'hours3'>, rate: number): number {
  if (entry.status === 'leave') return 0
  return (
    rate *
    (OT_RATES.hours15 * entry.hours15 +
      OT_RATES.hours1 * entry.hours1 +
      OT_RATES.hours2 * hours2Of(entry) +
      OT_RATES.hours3 * entry.hours3)
  )
}

/** วันลานี้ได้เงินไหม · บันทึกเก่าที่ไม่ได้แยก ให้ยอดเงินเท่าเดิม: รายเดือน = ได้ รายวัน = ไม่ได้ */
export function isPaidLeave(e: Pick<OtEntry, 'status' | 'leavePaid'>, payType: PayType = 'monthly'): boolean {
  return e.status === 'leave' && (e.leavePaid ?? payType === 'monthly')
}

/** ที่มาของเงินวันลา: wage = เงินเดือนหรือค่าแรงต่อวัน */
export type LeavePay = { payType?: PayType; wage: number }

export type PayCycle = {
  start: ISODate
  end: ISODate
  /** เดือนของรอบ (นับจากวันสิ้นรอบ) */
  year: number
  month: number
}

/** เลื่อนวันตัดรอบจากวันปกติได้ไม่เกินกี่วัน (ทั้งก่อนและหลัง) */
export const MAX_CUTOFF_SHIFT = 7

export const cycleKey = (year: number, month: number) => `${year}-${String(month).padStart(2, '0')}`
const prevMonth = (y: number, m: number): [number, number] => (m === 1 ? [y - 1, 12] : [y, m - 1])
const nextMonth = (y: number, m: number): [number, number] => (m === 12 ? [y + 1, 1] : [y, m + 1])

/** วันตัดรอบปกติของรอบเดือน year/month (เกินจำนวนวันของเดือน = วันสุดท้ายของเดือน) */
export function defaultCycleEnd(year: number, month: number, cutoffDay: number | null): ISODate {
  const last = lastDayOfMonth(year, month)
  return makeISO(year, month, cutoffDay === null ? last : Math.min(cutoffDay, last))
}

/** วันตัดรอบของรอบเดือน year/month: ใช้วันที่เลื่อนไว้ถ้ามี (และไม่ห่างจากวันปกติเกินกำหนด) */
export function cycleEnd(year: number, month: number, cutoffDay: number | null, overrides?: CutoffOverrides): ISODate {
  const normal = defaultCycleEnd(year, month, cutoffDay)
  const moved = overrides?.[cycleKey(year, month)]
  return moved && Math.abs(daysBetween(normal, moved)) <= MAX_CUTOFF_SHIFT ? moved : normal
}

/** รอบของเดือน year/month: เริ่มวันถัดจากวันตัดรอบเดือนก่อน ถึงวันตัดรอบเดือนนี้ */
export function cycleOf(year: number, month: number, cutoffDay: number | null, overrides?: CutoffOverrides): PayCycle {
  const [py, pm] = prevMonth(year, month)
  return {
    start: addDays(cycleEnd(py, pm, cutoffDay, overrides), 1),
    end: cycleEnd(year, month, cutoffDay, overrides),
    year,
    month,
  }
}

/** รอบเงินเดือนที่ date อยู่ (overrides = วันตัดรอบที่เลื่อนเฉพาะบางเดือน) */
export function cycleFor(date: ISODate, cutoffDay: number | null, overrides?: CutoffOverrides): PayCycle {
  const { year, month } = parts(date)
  const c = cycleOf(year, month, cutoffDay, overrides)
  if (date > c.end) return cycleOf(...nextMonth(year, month), cutoffDay, overrides)
  if (date < c.start) return cycleOf(...prevMonth(year, month), cutoffDay, overrides)
  return c
}

/** ลงย้อนหลังได้กี่เดือนก่อนวันที่เริ่มใช้แอป */
export const BACK_MONTHS = 12

/**
 * วันแรกที่ลงข้อมูลได้ = วันเริ่มของรอบที่อยู่ก่อนวันเริ่มใช้แอป BACK_MONTHS เดือน (null = ไม่จำกัด)
 * ดูทั้งวันตัดปกติและวันที่เลื่อน แล้วใช้วันที่เก่ากว่า เพื่อไม่ให้รอบแรกหายไปเมื่อเลื่อนวันตัด
 */
export function firstRecordDate(profile: Pick<Profile, 'startedOn' | 'cutoffDay' | 'cutoffOverrides'>): ISODate | null {
  if (!profile.startedOn) return null
  const { year, month, day } = parts(profile.startedOn)
  const index = year * 12 + month - 1 - BACK_MONTHS
  const [y, m] = [Math.floor(index / 12), (index % 12) + 1]
  const back = makeISO(y, m, Math.min(day, lastDayOfMonth(y, m)))
  const normal = cycleFor(back, profile.cutoffDay).start
  const moved = profileCycleFor(profile, back).start
  return normal < moved ? normal : moved
}

/** วันสุดท้ายที่ลงล่วงหน้าได้ = วันสิ้นรอบเงินเดือนหน้า */
export function lastRecordDate(profile: Pick<Profile, 'cutoffDay' | 'cutoffOverrides'>, today: ISODate): ISODate {
  return profileCycleFor(profile, addDays(profileCycleFor(profile, today).end, 1)).end
}

/** รอบของ profile ที่ date อยู่ (รวมวันตัดรอบที่เลื่อน) */
export function profileCycleFor(profile: Pick<Profile, 'cutoffDay' | 'cutoffOverrides'>, date: ISODate): PayCycle {
  return cycleFor(date, profile.cutoffDay, profile.cutoffOverrides)
}

/**
 * เลื่อนวันตัดรอบของรอบ year/month (end = null หรือวันปกติ = กลับไปใช้วันปกติ)
 * รอบถัดไปเริ่มวันถัดจากวันใหม่เอง เดือนอื่นไม่เปลี่ยน
 */
export function setCutoffOverride<P extends Pick<Profile, 'cutoffDay' | 'cutoffOverrides'>>(
  profile: P,
  year: number,
  month: number,
  end: ISODate | null,
): P {
  const next = { ...(profile.cutoffOverrides ?? {}) }
  const key = cycleKey(year, month)
  if (end === null || end === defaultCycleEnd(year, month, profile.cutoffDay)) delete next[key]
  else next[key] = end
  return { ...profile, cutoffOverrides: next }
}

/** ส่วนของโปรไฟล์ที่ใช้หาวันเงินเข้า */
export type PaydayRule = Pick<Profile, 'cutoffDay' | 'payday' | 'paydayOverrides'>
type CycleMonth = Pick<PayCycle, 'year' | 'month'>

/** เลื่อนวันเงินออกจากวันปกติได้ไม่เกินกี่วัน (ทั้งก่อนและหลัง) */
export const MAX_PAYDAY_SHIFT = 10

/**
 * วันเงินเข้าปกติของรอบ: วันจ่ายมาก่อนหรือตรงกับวันตัดรอบ = จ่ายเดือนถัดไป
 * เทียบจากค่าที่ตั้ง ไม่ใช่วันตัดจริงของรอบ เพื่อให้ ก.พ. และรอบที่เลื่อนวันตัดไม่กระโดดไปอีกเดือน
 */
export function normalPayday(c: CycleMonth, p: Pick<Profile, 'cutoffDay' | 'payday'>): ISODate {
  if (p.payday === null) return makeISO(c.year, c.month, lastDayOfMonth(c.year, c.month))
  const [y, m] = p.payday > (p.cutoffDay ?? 31) ? [c.year, c.month] : nextMonth(c.year, c.month)
  return makeISO(y, m, Math.min(p.payday, lastDayOfMonth(y, m)))
}

/** วันเงินเข้าของรอบ: ใช้วันที่เลื่อนไว้ถ้ามี (และไม่ห่างจากวันปกติเกินกำหนด) */
export function paydayFor(cycle: CycleMonth, p: PaydayRule): ISODate {
  const normal = normalPayday(cycle, p)
  const moved = p.paydayOverrides?.[cycleKey(cycle.year, cycle.month)]
  return moved && Math.abs(daysBetween(normal, moved)) <= MAX_PAYDAY_SHIFT ? moved : normal
}

/** เลื่อนวันเงินเข้าเฉพาะรอบ (date = null หรือวันปกติ = กลับไปใช้วันปกติ) รอบอื่นไม่เปลี่ยน */
export function setPaydayOverride<P extends PaydayRule>(profile: P, cycle: CycleMonth, date: ISODate | null): P {
  const next = { ...(profile.paydayOverrides ?? {}) }
  const key = cycleKey(cycle.year, cycle.month)
  if (date === null || date === normalPayday(cycle, profile)) delete next[key]
  else next[key] = date
  return { ...profile, paydayOverrides: next }
}

/** รอบรอบ ๆ เดือน year/month: วันตัดรอบหรือวันเงินเข้าที่เลื่อนข้ามเดือนอาจมาจากรอบพวกนี้ */
const cyclesAround = (year: number, month: number): CycleMonth[] =>
  [-2, -1, 0, 1].map((delta) => {
    const i = year * 12 + month - 1 + delta
    return { year: Math.floor(i / 12), month: (i % 12) + 1 }
  })

/**
 * รอบที่ตัดไปแล้วแต่เงินยังไม่ออก (รวมวันเงินออกเอง) · null = ไม่มีเงินรอบก่อนค้างอยู่
 * หน้าหลักโชว์ยอดของรอบนี้ไปก่อน วันถัดจากเงินออกจึงเปลี่ยนเป็นรอบใหม่
 */
export function unpaidCycle(p: PaydayRule & Pick<Profile, 'cutoffOverrides'>, today: ISODate): PayCycle | null {
  const prev = profileCycleFor(p, addDays(profileCycleFor(p, today).start, -1))
  return paydayFor(prev, p) >= today ? prev : null
}

/** วันเงินเข้าทั้งหมดที่อาจอยู่ในเดือน year/month */
export const paydaysAround = (p: PaydayRule, year: number, month: number): ISODate[] => cyclesAround(year, month).map((c) => paydayFor(c, p))

/** วันตัดรอบทั้งหมดที่อาจอยู่ในเดือน year/month */
export const cutoffsAround = (p: Pick<Profile, 'cutoffDay' | 'cutoffOverrides'>, year: number, month: number): ISODate[] =>
  cyclesAround(year, month).map((c) => cycleEnd(c.year, c.month, p.cutoffDay, p.cutoffOverrides))

/** วันหนึ่งในปฏิทินเกี่ยวกับวันตัดรอบหรือวันเงินออกของรอบไหน */
export type DayRole = {
  cycle: CycleMonth
  normal: ISODate // วันปกติของรอบนั้น
  current: ISODate // วันที่ใช้อยู่ (อาจเลื่อนแล้ว)
  isIt: boolean // วันนี้คือวันที่ใช้อยู่ · false = ตั้งเป็นวันนี้แทนได้
}

function roleOf(date: ISODate, max: number, normalOf: (c: CycleMonth) => ISODate, currentOf: (c: CycleMonth) => ISODate): DayRole | null {
  const { year, month } = parts(date)
  const all = cyclesAround(year, month).map((cycle) => ({ cycle, normal: normalOf(cycle), current: currentOf(cycle) }))
  const it = all.find((r) => r.current === date)
  if (it) return { ...it, isIt: true }
  const gap = (r: { normal: ISODate }) => Math.abs(daysBetween(r.normal, date))
  const near = all.reduce((a, b) => (gap(b) < gap(a) ? b : a))
  return gap(near) <= max ? { ...near, isIt: false } : null
}

/** null = ไกลจากวันตัดรอบปกติเกินกว่าจะเลื่อนมาได้ */
export const cutoffRole = (p: Pick<Profile, 'cutoffDay' | 'cutoffOverrides'>, date: ISODate): DayRole | null =>
  roleOf(date, MAX_CUTOFF_SHIFT, (c) => defaultCycleEnd(c.year, c.month, p.cutoffDay), (c) => cycleEnd(c.year, c.month, p.cutoffDay, p.cutoffOverrides))

/** null = ไกลจากวันเงินออกปกติเกินกว่าจะเลื่อนมาได้ */
export const paydayRole = (p: PaydayRule, date: ISODate): DayRole | null => roleOf(date, MAX_PAYDAY_SHIFT, (c) => normalPayday(c, p), (c) => paydayFor(c, p))

/** วันที่ date เงินออกไหม (ของรอบไหนก็ได้) */
export const isPaydayOn = (p: PaydayRule, date: ISODate): boolean => paydaysAround(p, parts(date).year, parts(date).month).includes(date)

/** แบ่งรอบเป็นช่วงละ 7 วัน นับจากวันเริ่มรอบ */
export function cycleWeeks(cycle: PayCycle): { start: ISODate; end: ISODate }[] {
  const weeks: { start: ISODate; end: ISODate }[] = []
  const total = daysBetween(cycle.start, cycle.end) + 1
  for (let offset = 0; offset < total; offset += 7) {
    const start = addDays(cycle.start, offset)
    const end = addDays(cycle.start, Math.min(offset + 6, total - 1))
    weeks.push({ start, end })
  }
  return weeks
}

export function inRange(date: ISODate, start: ISODate, end: ISODate): boolean {
  return date >= start && date <= end
}

/** วันที่นับเป็น "มาทำงาน" สำหรับรายได้ต่อวัน (เช่น ค่าอาหาร) */
/**
 * รายวัน: วันนี้ได้ค่าแรงรายวันไหม
 * - ได้เฉพาะวันที่บันทึกเป็น "วันทำงาน"
 * - ถ้ามีชั่วโมง 2 เท่า (ทำงานวันหยุด/สองแรง) ค่า 2 เท่านั้นคือค่าแรงของวันนั้นแล้ว ไม่จ่ายรายวันซ้ำ
 *   (เช่น ค่าแรง 800 ทำวันหยุด 8 ชม. = 1,600 ไม่ใช่ 800 + 1,600)
 */
export function getsDailyWage(e: Pick<OtEntry, 'status' | 'hours2'>): boolean {
  return e.status === 'work' && hours2Of(e) === 0
}

export function isWorkedDay(e: OtEntry): boolean {
  if (e.status === 'leave') return false
  if (e.status === 'work') return true
  return e.hours15 + e.hours1 + hours2Of(e) + e.hours3 > 0
}

export type CycleSummary = {
  payType: PayType
  wage: number // เงินเดือน หรือค่าแรงต่อวัน ของรอบนี้
  paidDays: number // รายวัน: จำนวนวันทำงานที่ได้ค่าแรง รวม assumedDays (รายเดือน = 0)
  assumedDays: number // รายวัน: วันจันทร์–ศุกร์ที่ผ่านมาแล้วแต่ยังไม่บันทึก นับเป็นวันทำงาน (รายเดือน = 0)
  salary: number // เงินเดือนของรอบนี้ หรือค่าแรงรายวัน × paidDays
  leave: { paidDays: number; unpaidDays: number; amount: number } // รายวัน: + ค่าแรงวันลา · รายเดือน: − เงินเดือน ÷ 30 ต่อวัน
  rate: number
  hours: { hours15: number; hours1: number; hours2: number; hours3: number }
  ot: { hours15: number; hours1: number; hours2: number; hours3: number; total: number }
  workedDays: number
  items: { id: string; name: string; amount: number; perDay: boolean; days?: number }[]
  base: number // เงินเดือน + รายได้อื่น ± วันลา
  total: number // base + ot (ก่อนหัก)
  deductions: DeductionRow[] // รายการหักที่ผู้ใช้ตั้งไว้ (ไม่ได้ตั้ง = ว่าง)
  deducted: number
  net: number // total − deducted ไม่ต่ำกว่า 0
}

/**
 * วันทำงานปกติ (จ.–ศ. หรือ จ.–ส.) ในรอบที่ผ่านมาแล้ว (ก่อน today) แต่ยังไม่มีบันทึก
 * วันนี้ไม่นับให้เอง พอลงแล้วยอดจึงขยับให้เห็นค่าแรงของวัน
 * คนรายวันมักบันทึกเฉพาะวันที่มี OT ถ้าไม่นับวันเหล่านี้ ค่าแรงในสรุปจะต่ำกว่าจริงมาก
 * startedOn: เริ่มนับตั้งแต่วันที่เริ่มใช้แอป (วันก่อนหน้านั้นนับเฉพาะที่ผู้ใช้บันทึกเอง)
 */
export function unrecordedWeekdays(
  cycle: PayCycle,
  entries: OtEntry[],
  today: ISODate,
  workWeek: WorkWeek = 'mon-fri',
  startedOn?: ISODate,
): number {
  const recorded = new Set(entries.map((e) => e.workDate))
  const last = today <= cycle.end ? addDays(today, -1) : cycle.end
  let n = 0
  const first = startedOn && startedOn > cycle.start ? startedOn : cycle.start
  for (let d = first; d <= last; d = addDays(d, 1)) {
    if (!recorded.has(d) && defaultStatusFor(d, workWeek) === 'work') n++
  }
  return n
}

/**
 * สรุปรอบเงินเดือน
 * today: วันที่ลงล่วงหน้ายังไม่นับจนกว่าจะถึงวันนั้น และรายวันนับวันธรรมดาที่ผ่านมาแล้วแต่ยังไม่บันทึกเป็นวันทำงาน (ไม่ใส่ = นับตามที่ลงไว้ทั้งหมด)
 * withPlanned: รวมวันที่ลงล่วงหน้าด้วย = ยอดของรอบถ้าทำตามที่ลงไว้
 */
export function summarizeCycle(
  profile: Profile,
  items: IncomeItem[],
  entries: OtEntry[],
  cycle: PayCycle,
  today?: ISODate,
  withPlanned = false,
): CycleSummary {
  const payType = profile.payType ?? 'monthly'
  const wage = salaryForCycle(profile, cycle)
  const rate = hourlyRate(wage, payType)
  const inCycle = entries.filter((e) => inRange(e.workDate, cycle.start, cycle.end) && (!today || withPlanned || e.workDate <= today))
  // รายวัน: ได้ค่าแรงวันที่บันทึกเป็น "วันทำงาน" + วันธรรมดาที่ยังไม่บันทึก
  // (ลาและวันหยุดไม่ได้ ชั่วโมงวันหยุดคิดเป็น OT)
  const assumedDays = payType === 'daily' && today ? unrecordedWeekdays(cycle, inCycle, today, profile.workWeek, profile.startedOn) : 0
  const paidDays = payType === 'daily' ? inCycle.filter(getsDailyWage).length + assumedDays : 0
  const salary = payType === 'daily' ? wage * paidDays : wage
  const hours = { hours15: 0, hours1: 0, hours2: 0, hours3: 0 }
  for (const e of inCycle) {
    if (e.status === 'leave') continue
    hours.hours15 += e.hours15
    hours.hours1 += e.hours1
    hours.hours2 += hours2Of(e)
    hours.hours3 += e.hours3
  }
  const ot = {
    hours15: rate * OT_RATES.hours15 * hours.hours15,
    hours1: rate * OT_RATES.hours1 * hours.hours1,
    hours2: rate * OT_RATES.hours2 * hours.hours2,
    hours3: rate * OT_RATES.hours3 * hours.hours3,
    total: 0,
  }
  ot.total = ot.hours15 + ot.hours1 + ot.hours2 + ot.hours3
  const workedDays = inCycle.filter(isWorkedDay).length + assumedDays
  const itemRows = [...items]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((it) =>
      it.perDay
        ? { id: it.id, name: it.name, amount: it.amount * workedDays, perDay: true, days: workedDays }
        : { id: it.id, name: it.name, amount: it.amount, perDay: false },
    )
  const leaves = inCycle.filter((e) => e.status === 'leave')
  const paidLeave = leaves.filter((e) => isPaidLeave(e, payType)).length
  const unpaidLeave = leaves.length - paidLeave
  const leave = {
    paidDays: paidLeave,
    unpaidDays: unpaidLeave,
    amount: payType === 'daily' ? wage * paidLeave : -Math.min(wage, (wage / 30) * unpaidLeave) || 0,
  }
  const base = salary + leave.amount + itemRows.reduce((sum, r) => sum + r.amount, 0)
  const total = base + ot.total
  const deductions = deductionRows(deductionsForCycle(profile, cycle), salary + leave.amount, cycle.year)
  const deducted = deductions.reduce((sum, r) => sum + r.amount, 0)
  return {
    payType, wage, paidDays, assumedDays, salary, leave, rate, hours, ot, workedDays, items: itemRows, base, total,
    deductions, deducted, net: Math.max(0, total - deducted),
  }
}

const baht = new Intl.NumberFormat('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const bahtWhole = new Intl.NumberFormat('th-TH', { maximumFractionDigits: 0 })

/** 1234.5 → "1,234.50" */
export function formatBaht(n: number): string {
  return baht.format(n)
}

/** 1234.5 → "1,235" */
export function formatBahtWhole(n: number): string {
  return bahtWhole.format(n)
}

/** 1150 → "1,150", 337.5 → "337.50" (มีสตางค์ค่อยแสดง) */
export function formatAmount(n: number): string {
  return Number.isInteger(Math.round(n * 100) / 100) ? formatBahtWhole(n) : formatBaht(n)
}

/** สถานะเริ่มต้นของวันที่ยังไม่ได้บันทึก: เสาร์–อาทิตย์เป็นวันหยุด */
export function defaultStatusFor(date: ISODate, workWeek: WorkWeek = 'mon-fri'): 'work' | 'off' {
  const { weekday } = parts(date)
  if (weekday === 0) return 'off'
  if (weekday === 6) return workWeek === 'mon-sat' ? 'work' : 'off'
  return 'work'
}

/** 2 → "2", 2.5 → "2.5" */
export function formatHours(h: number): string {
  return Number.isInteger(h) ? String(h) : h.toFixed(1)
}

/**
 * ชั่วโมง OT เก็บเป็นชั่วโมงทศนิยม แต่คิดละเอียดถึงนาที (บางบริษัทจ่ายตามนาทีจริง เช่น 4–5 นาที)
 * เก็บทศนิยม 4 ตำแหน่ง (ตรงกับคอลัมน์ numeric(6,4)) พอให้แปลงกลับเป็นนาทีได้ตรง
 */
export const toMinutes = (h: number): number => Math.round(h * 60)
export const fromMinutes = (m: number): number => Math.round((m / 60) * 10000) / 10000

/** แยกเป็น ชม. กับ นาที */
export function splitHours(h: number): { h: number; m: number } {
  const total = toMinutes(h)
  return { h: Math.floor(total / 60), m: total % 60 }
}

/** 2 → "2 ชม.", 2.0833 → "2 ชม. 5 นาที", 0.75 → "45 นาที", 0 → "0 ชม." */
export function formatDuration(h: number): string {
  const { h: hh, m } = splitHours(h)
  if (m === 0) return `${hh} ชม.`
  if (hh === 0) return `${m} นาที`
  return `${hh} ชม. ${m} นาที`
}

export type WeekOt = { start: ISODate; end: ISODate; hours: number | null } // null = ยังไม่ถึง

/** ชั่วโมงรวมของวันหนึ่ง (OT และทำงานวันหยุด) */
export const totalHours = (e: OtEntry): number =>
  e.status === 'leave' ? 0 : e.hours1 + e.hours15 + hours2Of(e) + e.hours3

/** ชั่วโมง OT แต่ละสัปดาห์ในรอบ (สัปดาห์ที่ยังไม่เริ่มเป็น null · วันที่ลงล่วงหน้ายังไม่นับ) */
export function weeklyOt(cycle: PayCycle, entries: OtEntry[], today: ISODate): WeekOt[] {
  return cycleWeeks(cycle).map((w) => {
    if (w.start > today) return { ...w, hours: null }
    const hours = entries
      .filter((e) => inRange(e.workDate, w.start, w.end) && e.workDate <= today)
      .reduce((sum, e) => sum + totalHours(e), 0)
    return { ...w, hours }
  })
}

/** ข้อความวันเงินเข้า */
export function paydayText(payday: ISODate, today: ISODate): { label: string; daysLeft: number } {
  const daysLeft = daysBetween(today, payday)
  return { label: daysLeft > 0 ? `อีก ${daysLeft} วัน` : daysLeft === 0 ? 'วันนี้' : 'เข้าแล้ว', daysLeft }
}

/**
 * แปลงชั่วโมงที่ผู้ใช้พิมพ์ → ตัวเลข (ปัดเป็นทีละครึ่งชั่วโมง เหมือนปุ่ม − / +)
 * รับได้: "2", "2.5", "2,5", ".5", "2:30" (ชม.:นาที), ช่องว่าง = 0
 * พิมพ์ผิดรูปแบบ → null, เกินสูงสุด → ใช้ค่าสูงสุด
 */
export function parseHoursInput(input: string, max = 16): number | null {
  const s = input.trim().replace(',', '.')
  if (s === '') return 0
  let minutes: number
  // "2 ชม. 5 นาที", "2ชม 5น", "45 นาที"
  const thai = s.match(/^(?:(\d{1,2})\s*ชม\.?)?\s*(?:(\d{1,3})\s*(?:นาที|น\.?))?$/)
  const hm = s.match(/^(\d{1,2}):([0-5]?\d)$/)
  if (hm) minutes = Number(hm[1]) * 60 + Number(hm[2])
  else if (/^\d*\.?\d+$|^\d+\.$/.test(s)) minutes = Number(s) * 60
  else if (thai && (thai[1] !== undefined || thai[2] !== undefined)) minutes = Number(thai[1] ?? 0) * 60 + Number(thai[2] ?? 0)
  else return null
  if (!Number.isFinite(minutes)) return null
  return fromMinutes(Math.min(max * 60, Math.round(minutes)))
}

/** ชั่วโมง + นาทีจากช่องกรอกสองช่อง (ว่าง = 0) · null = พิมพ์ผิด */
export function hoursFromParts(hText: string, mText: string, max = 16): number | null {
  const h = hText.trim() === '' ? 0 : /^\d{1,2}$/.test(hText.trim()) ? Number(hText.trim()) : NaN
  const m = mText.trim() === '' ? 0 : /^\d{1,3}$/.test(mText.trim()) ? Number(mText.trim()) : NaN
  if (Number.isNaN(h) || Number.isNaN(m)) return null
  return fromMinutes(Math.min(max * 60, h * 60 + m))
}
