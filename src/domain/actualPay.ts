import type { ISODate } from './dates'
import { parseAmount } from './number'
import { cycleKey, formatAmount, formatDuration, OT_RATES, type CycleSummary, type PayCycle } from './pay'
import { RATE_INFO, RATE_KEYS } from './rates'
import type { ActualPay, PayRecord, Profile } from './types'

/** เงินของรอบเข้าแล้ว (ถึงวันเงินออก) และเป็นรอบที่ใช้แอปอยู่ = ถามได้ว่าตรงไหม */
export const isPaidOut = (profile: Pick<Profile, 'startedOn'>, cycle: PayCycle, payday: ISODate, today: ISODate) =>
  payday <= today && (!profile.startedOn || profile.startedOn <= cycle.end)

export const actualPayOf = (profile: Pick<Profile, 'actualPay'>, cycle: PayCycle): PayRecord | null =>
  profile.actualPay?.[cycleKey(cycle.year, cycle.month)] ?? null

/** record = null คือลบของรอบนั้น · เหลือว่างยังเก็บ {} ไว้ เพื่อให้ค่าว่างถูกส่งไปทับในระบบ */
export function setActualPay<P extends Pick<Profile, 'actualPay'>>(profile: P, cycle: PayCycle, record: PayRecord | null): P {
  const next: ActualPay = { ...(profile.actualPay ?? {}) }
  const key = cycleKey(cycle.year, cycle.month)
  if (record === null) delete next[key]
  else next[key] = record
  return { ...profile, actualPay: next }
}

/** ได้จริง − ที่แอปคิด · ต่างกันไม่ถึง 1 บาท (การปัดเศษ) ถือว่าตรง = 0 */
export function payDiff(actual: number, estimate: number): number {
  const diff = Math.round((actual - estimate) * 100) / 100
  return Math.abs(diff) < 1 ? 0 : diff
}

/** หนึ่งบรรทัดที่เทียบกับสลิปได้ · OT กรอกเป็นชั่วโมง บรรทัดอื่นกรอกเป็นบาท */
export type SlipLine = {
  id: string
  name: string
  note: string
  unit: 'baht' | 'hours'
  expected: number // บาทหรือชั่วโมง ตาม unit
  amount: number // ผลต่อเงินที่ได้ (รายการหักติดลบ)
  perHour?: number
}

export function slipLines(s: CycleSummary): SlipLine[] {
  const baht = (id: string, name: string, amount: number, note = ''): SlipLine => ({ id, name, note, unit: 'baht', expected: Math.abs(amount), amount })
  const daily = s.payType === 'daily'
  // ครบทุกเรท เพราะสลิปอาจมี OT ที่ยังไม่ได้ลงในแอป (หน้าจอซ่อนเรทที่ไม่มีชั่วโมงไว้หลังลิงก์)
  const ot = RATE_KEYS.map((k): SlipLine => {
    const perHour = s.rate * OT_RATES[k]
    return {
      id: k,
      name: `OT ${RATE_INFO[k].label}`,
      note: s.hours[k] > 0 ? `${formatDuration(s.hours[k])} × ${formatAmount(perHour)}` : 'ไม่ได้ลงไว้',
      unit: 'hours',
      expected: s.hours[k],
      amount: s.ot[k],
      perHour,
    }
  })
  return [
    baht('salary', daily ? 'ค่าแรง' : 'เงินเดือน', s.salary, daily ? `${s.paidDays} วัน` : 'ทั้งรอบ'),
    ...(s.leave.amount !== 0 ? [baht('leave', daily ? 'ลาได้เงิน' : 'หักลาไม่ได้เงิน', s.leave.amount)] : []),
    ...ot,
    ...s.items.map((it) => baht(`item:${it.id}`, it.name, it.amount, it.perDay ? `${it.days} วัน` : 'รายเดือน')),
    ...s.deductions.map((d) => baht(`deduct:${d.name}`, d.name, -d.amount, 'รายการหัก')),
  ]
}

/** "20", "20.5", "20:30" → ชั่วโมง · อ่านไม่ออก = null */
export function parseSlipHours(input: string): number | null {
  const clock = /^(\d{1,3}):([0-5]?\d)$/.exec(input.trim())
  if (clock) return Number(clock[1]) + Number(clock[2]) / 60
  return parseAmount(input.trim())
}

export const parseSlip = (line: SlipLine, input: string): number | null =>
  line.unit === 'hours' ? parseSlipHours(input) : parseAmount(input)

/** บรรทัดนี้ทำให้เงินที่ได้ต่างจากแอปกี่บาท (บวก = สลิปได้มากกว่า) · 0 = ตรง */
export function lineDiff(line: SlipLine, slip: number): number {
  if (line.unit === 'hours') return payDiff(slip * line.perHour!, line.expected * line.perHour!)
  return line.amount < 0 ? payDiff(line.expected, slip) : payDiff(slip, line.amount)
}
