import { addDays, type ISODate } from './dates'
import { inRange, profileCycleFor, summarizeCycle, type CycleSummary, type PayCycle } from './pay'
import type { IncomeItem, OtEntry, Profile } from './types'

/** รายได้รอบหนึ่ง แยกเป็น 3 ส่วนสำหรับกราฟแท่งซ้อน */
export type IncomeSplit = {
  cycle: PayCycle
  salary: number // เงินเดือน/ค่าแรง รวมผลของวันลา
  other: number // รายได้อื่นที่ผู้ใช้ตั้งเอง (ค่าอาหาร เบี้ยขยัน …)
  ot: number
  total: number // ก่อนหัก (ตรงกับ CycleSummary.total)
  summary: CycleSummary
}

/**
 * รอบล่าสุดไม่เกิน count รอบ ที่จบที่รอบของ last เรียงเก่า → ใหม่
 * ไม่ย้อนไปก่อนรอบของ from (วันแรกที่มีข้อมูล) เพื่อไม่ให้มีแท่งว่างของช่วงที่ยังไม่ได้ใช้แอป
 */
export function recentCycles(profile: Profile, last: ISODate, count: number, from: ISODate | null): PayCycle[] {
  const first = from ? profileCycleFor(profile, from).start : null
  const out: PayCycle[] = []
  let c = profileCycleFor(profile, last)
  while (out.length < count) {
    out.unshift(c)
    if (first && c.start <= first) break
    c = profileCycleFor(profile, addDays(c.start, -1))
  }
  return out
}

/** แยกยอดของรอบเป็น เงินเดือน / รายได้อื่น / OT (ส่วนที่ติดลบ เช่น ลาไม่รับเงินเกินเงินเดือน ปัดเป็น 0) */
export function splitIncome(s: CycleSummary, cycle: PayCycle): IncomeSplit {
  const other = Math.max(0, s.items.reduce((sum, it) => sum + it.amount, 0))
  const salary = Math.max(0, s.base - other)
  const ot = Math.max(0, s.ot.total)
  return { cycle, salary, other, ot, total: salary + other + ot, summary: s }
}

/** ยอดของหลายรอบ จากบันทึกที่ครอบคลุมทุกรอบ (วันที่ลงล่วงหน้ายังไม่นับ เหมือนการ์ดยอดเงิน) */
export function incomeHistory(profile: Profile, items: IncomeItem[], entries: OtEntry[], cycles: PayCycle[], today: ISODate): IncomeSplit[] {
  return cycles.map((c) => {
    const mine = entries.filter((e) => inRange(e.workDate, c.start, c.end))
    return splitIncome(summarizeCycle(profile, items, mine, c, today), c)
  })
}

/** สเกลแกนตั้ง: ขั้นละ 5k/10k/20k… ให้มีเส้น 2–4 เส้น และแท่งสูงสุดไม่ชนขอบบน */
export function chartScale(max: number): { top: number; ticks: number[] } {
  const steps = [1000, 2000, 5000, 10000, 20000, 50000, 100000]
  const step = steps.find((s) => max / s <= 4) ?? 100000
  const top = Math.max(step, Math.ceil(max / step) * step)
  const ticks: number[] = []
  for (let t = top; t >= 0; t -= step) ticks.push(t)
  return { top, ticks }
}

/** 30000 → "30k", 2500 → "2.5k", 0 → "0" */
export function shortBaht(n: number): string {
  if (n === 0) return '0'
  const k = n / 1000
  return `${Number.isInteger(k) ? k : k.toFixed(1)}k`
}
