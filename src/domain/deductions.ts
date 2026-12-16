import type { ISODate } from './dates'
import type { PayCycle } from './pay'
import type { DeductionChange, Deductions, Profile } from './types'

/**
 * รายการหักจากเงินเดือน
 * ตั้งแล้วมีผลตั้งแต่รอบที่ตั้ง รอบก่อนหน้ายังใช้ของเดิม (ไม่เคยตั้ง = ไม่หัก)
 */

export const NO_DEDUCTIONS: Deductions = { sso: null, fund: null, others: [] }
export const MAX_FUND_PERCENT = 15 // ส่วนของลูกจ้างตามกฎหมายกองทุนสำรองเลี้ยงชีพ 2–15%
export const MAX_OTHERS = 10

const SSO_PERCENT = 5
/** ค่าจ้างสูงสุดที่ใช้คิดประกันสังคม ม.33 ตามปี ค.ศ. ของรอบ */
const SSO_WAGE_CAPS = [
  { year: 2032, wage: 23000 },
  { year: 2029, wage: 20000 },
  { year: 2026, wage: 17500 },
]
const ssoWageCap = (year: number) => SSO_WAGE_CAPS.find((c) => year >= c.year)?.wage ?? 15000

/** ประกันสังคมสูงสุดต่อเดือนของปีนั้น */
export const ssoMax = (year: number) => (ssoWageCap(year) * SSO_PERCENT) / 100
/** 5% ของค่าจ้างไม่เกินเพดาน ปัดเป็นบาท */
export const autoSso = (wages: number, year: number) => Math.round((Math.min(Math.max(0, wages), ssoWageCap(year)) * SSO_PERCENT) / 100)

const toSatang = (n: number) => Math.round(n * 100) / 100
export const fundAmount = (fund: NonNullable<Deductions['fund']>, wages: number) =>
  fund.unit === 'baht' ? fund.value : toSatang((Math.max(0, wages) * fund.value) / 100)

export type DeductionRow = { name: string; amount: number }

/** wages = เงินเดือนหรือค่าแรงของรอบ รวมผลของวันลา ไม่รวม OT และรายได้อื่น */
export function deductionRows(d: Deductions, wages: number, year: number): DeductionRow[] {
  const rows: DeductionRow[] = []
  if (d.sso !== null) rows.push({ name: 'ประกันสังคม', amount: d.sso === 'auto' ? autoSso(wages, year) : d.sso })
  if (d.fund) rows.push({ name: `กองทุนสำรองเลี้ยงชีพ${d.fund.unit === 'percent' ? ` ${d.fund.value}%` : ''}`, amount: fundAmount(d.fund, wages) })
  return [...rows, ...d.others]
}

export const deductionCount = (d: Deductions) => (d.sso !== null ? 1 : 0) + (d.fund ? 1 : 0) + d.others.length

const sorted = (changes: DeductionChange[] = []) => [...changes].sort((a, b) => a.from.localeCompare(b.from))
const contents = ({ sso, fund, others }: Deductions): Deductions => ({ sso, fund, others })

/** รายการหักที่ใช้กับรอบนี้ (นับแบบเดียวกับเงินเดือน: ครั้งล่าสุดที่เริ่มไม่เกินวันสิ้นรอบ) */
export function deductionsForCycle(profile: Pick<Profile, 'deductions'>, cycle: Pick<PayCycle, 'end'>): Deductions {
  const change = sorted(profile.deductions).findLast((c) => c.from <= cycle.end)
  return change ? contents(change) : NO_DEDUCTIONS
}

/** ใช้ตั้งแต่รอบที่เริ่มวัน from เป็นต้นไป */
export function setDeductions(profile: Profile, next: Deductions, from: ISODate): Profile {
  const before = sorted(profile.deductions).filter((c) => c.from < from)
  const last = before.at(-1)
  const same = JSON.stringify(contents(last ?? NO_DEDUCTIONS)) === JSON.stringify(contents(next))
  return { ...profile, deductions: same ? before : [...before, { from, ...contents(next) }] }
}

const positive = (v: unknown): number | null => {
  const n = typeof v === 'number' || typeof v === 'string' ? Number(v) : NaN
  return Number.isFinite(n) && n > 0 ? n : null
}

/** อ่านจากฐานข้อมูล (jsonb) ข้ามส่วนที่อ่านไม่ออก ไม่ให้หน้าหลักพัง */
export function parseDeductions(raw: unknown): DeductionChange[] {
  if (!Array.isArray(raw)) return []
  return sorted(
    raw.flatMap((r: Record<string, unknown> | null): DeductionChange[] => {
      if (!r || typeof r.from !== 'string') return []
      const f = r.fund as Record<string, unknown> | null | undefined
      const value = positive(f?.value)
      return [{
        from: r.from,
        sso: r.sso === 'auto' ? 'auto' : positive(r.sso),
        fund: f && value ? { unit: f.unit === 'baht' ? 'baht' : 'percent', value } : null,
        others: (Array.isArray(r.others) ? r.others : []).flatMap((o: Record<string, unknown> | null) => {
          const amount = positive(o?.amount)
          return typeof o?.name === 'string' && amount ? [{ name: o.name, amount }] : []
        }),
      }]
    }),
  )
}
