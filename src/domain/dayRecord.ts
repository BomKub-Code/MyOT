import { HOLIDAY_WORK_HOURS } from './dailyDay'
import type { ISODate } from './dates'
import { entryOtAmount, formatDuration, hours2Of, isPaidLeave, isWorkedDay, getsDailyWage, hourlyRate, totalHours, type LeavePay } from './pay'
import { RATE_INFO, RATE_KEYS, type RateKey } from './rates'
import type { IncomeItem, OtEntry, PayType } from './types'

/**
 * แผ่นลงบันทึก: ถามว่าวันนั้นเป็นยังไงก่อน แล้วค่อยถามชั่วโมง แอปเลือกเรทให้
 * - ot        ไปทำงาน มี OT         → เรท 1.5
 * - work      ไปทำงาน ไม่มี OT
 * - holiday   ไปทำงานในวันหยุด      → เวลางาน (รายเดือน 1 เท่า / รายวัน 2 เท่า) + ทำต่อ 3 เท่า
 * - off       หยุด
 * - paidLeave ลาได้เงิน · unpaidLeave ลาไม่ได้เงิน
 */
export type RecordKind = 'ot' | 'work' | 'holiday' | 'off' | 'paidLeave' | 'unpaidLeave'

/** ค่าในขั้นใส่ชั่วโมง: base = OT หลังเลิกงาน หรือเวลางานในวันหยุด · extra = ทำต่อจนเป็น OT ในวันหยุด */
export type HoursDraft = { base: number; baseRate: RateKey; extra: number; extraRate: RateKey }

export const BASE_MAX: Record<'ot' | 'holiday', number> = { ot: 16, holiday: HOLIDAY_WORK_HOURS }

export function emptyDraft(kind: 'ot' | 'holiday', payType: PayType = 'monthly'): HoursDraft {
  return kind === 'ot'
    ? { base: 0, baseRate: 'hours15', extra: 0, extraRate: 'hours3' }
    : { base: HOLIDAY_WORK_HOURS, baseRate: payType === 'daily' ? 'hours2' : 'hours1', extra: 0, extraRate: 'hours3' }
}

/** เรทที่เปลี่ยนได้ · รายวันวันทำงานปกติไม่มี 2 เท่า เพราะ 2 เท่าแปลว่าทำวันหยุดแทนค่าแรง (กันจ่ายค่าแรงหาย) */
export function rateChoices(kind: 'ot' | 'holiday', payType: PayType = 'monthly'): RateKey[] {
  return kind === 'ot' && payType === 'daily' ? ['hours1', 'hours15', 'hours3'] : RATE_KEYS
}

const usedRates = (e: OtEntry): RateKey[] => RATE_KEYS.filter((k) => (e[k] ?? 0) > 0)

export function kindOf(e: OtEntry, payType: PayType = 'monthly'): RecordKind {
  if (e.status === 'leave') return isPaidLeave(e, payType) ? 'paidLeave' : 'unpaidLeave'
  const used = usedRates(e)
  if (e.status === 'off' || (payType === 'daily' && hours2Of(e) > 0)) return used.length > 0 ? 'holiday' : 'off'
  return used.length > 0 ? 'ot' : 'work'
}

/** อ่านบันทึกเดิมกลับเป็นค่าในแผ่น · null = ลงไว้หลายเรทเกินที่แผ่นนี้แสดงได้ ต้องเปิดหน้าลงแบบละเอียด */
export function draftOf(e: OtEntry, payType: PayType = 'monthly'): HoursDraft | null {
  const kind = kindOf(e, payType)
  if (kind !== 'ot' && kind !== 'holiday') return emptyDraft('ot', payType)
  const used = usedRates(e)
  const hours = (k: RateKey) => e[k] ?? 0
  if (kind === 'ot') return used.length === 1 ? { ...emptyDraft('ot'), base: hours(used[0]), baseRate: used[0] } : null
  const blank = emptyDraft('holiday', payType)
  if (used.length > 2) return null
  const base = used.filter((k) => k === 'hours1' || k === 'hours2')
  const extra = used.filter((k) => k === 'hours15' || k === 'hours3')
  if (base.length > 1 || extra.length > 1 || (base[0] && hours(base[0]) > BASE_MAX.holiday)) return null
  return {
    base: base[0] ? hours(base[0]) : 0,
    baseRate: base[0] ?? blank.baseRate,
    extra: extra[0] ? hours(extra[0]) : 0,
    extraRate: extra[0] ?? blank.extraRate,
  }
}

/** ค่าในแผ่น → บันทึกที่จะเก็บ (หมายเหตุเดิมไม่หาย) */
export function entryFrom(workDate: string, kind: RecordKind, d: HoursDraft, note = ''): OtEntry {
  const e: OtEntry = { workDate, status: 'work', hours1: 0, hours15: 0, hours2: 0, hours3: 0, note }
  if (kind === 'paidLeave' || kind === 'unpaidLeave') return { ...e, status: 'leave', leavePaid: kind === 'paidLeave' }
  if (kind === 'off') return { ...e, status: 'off' }
  if (kind === 'work') return e
  const out: OtEntry = { ...e, status: kind === 'holiday' ? 'off' : 'work', [d.baseRate]: d.base }
  if (kind === 'holiday') out[d.extraRate] = (out[d.extraRate] ?? 0) + d.extra
  return out
}

export type DayPart = { label: string; amount: number }

/** เงินของวันเดียวแยกเป็นบรรทัด · รายเดือน = ส่วนที่เพิ่ม/ลดจากเงินเดือน · รายวัน = เงินทั้งวัน */
export function dayParts(e: OtEntry, pay: LeavePay, items: IncomeItem[]): DayPart[] {
  const { wage } = pay
  const payType = pay.payType ?? 'monthly'
  const rate = hourlyRate(wage, payType)
  const out: DayPart[] = []
  if (e.status === 'leave') {
    const paid = isPaidLeave(e, payType)
    if (payType === 'daily' && paid) out.push({ label: 'ค่าแรงวันลา', amount: wage })
    if (payType === 'monthly' && !paid) out.push({ label: 'หักลาไม่ได้เงิน', amount: -wage / 30 })
    return out
  }
  if (payType === 'daily' && getsDailyWage(e)) out.push({ label: 'ค่าแรง', amount: wage })
  for (const k of usedRates(e)) {
    const amount = entryOtAmount({ status: e.status, hours1: 0, hours15: 0, hours2: 0, hours3: 0, [k]: e[k] }, rate)
    const word = e.status === 'off' && (k === 'hours1' || k === 'hours2') ? 'วันหยุด' : 'OT'
    out.push({ label: `${word} ${formatDuration(e[k] ?? 0)} × ${RATE_INFO[k].label}`, amount })
  }
  if (isWorkedDay(e)) for (const it of items) if (it.perDay) out.push({ label: it.name, amount: it.amount })
  return out
}

export const dayTotal = (e: OtEntry, pay: LeavePay, items: IncomeItem[]): number =>
  dayParts(e, pay, items).reduce((sum, p) => sum + p.amount, 0)

/** วันที่ลงล่วงหน้าไว้และยังไม่ถึง: ยังไม่อยู่ในยอดเงิน ชั่วโมงรวม หรือ Level (null = ไม่มี) */
export function plannedOf(entries: OtEntry[], today: ISODate, pay: LeavePay, items: IncomeItem[]): { days: number; hours: number; amount: number } | null {
  const ahead = entries.filter((e) => e.workDate > today)
  if (ahead.length === 0) return null
  return {
    days: ahead.length,
    hours: ahead.reduce((sum, e) => sum + totalHours(e), 0),
    amount: ahead.reduce((sum, e) => sum + dayTotal(e, pay, items), 0),
  }
}

/** สรุปวันเดียวเป็นข้อความสั้น */
export function dayText(e: OtEntry, payType: PayType = 'monthly'): string {
  const kind = kindOf(e, payType)
  const total = RATE_KEYS.reduce((s, k) => s + (e[k] ?? 0), 0)
  switch (kind) {
    case 'paidLeave':
      return 'ลาได้เงิน'
    case 'unpaidLeave':
      return 'ลาไม่ได้เงิน'
    case 'off':
      return 'หยุด'
    case 'work':
      return 'ไปทำงาน ไม่มี OT'
    case 'ot':
      return `OT ${formatDuration(total)}`
    case 'holiday':
      return `ทำงานวันหยุด ${formatDuration(total)}`
  }
}
