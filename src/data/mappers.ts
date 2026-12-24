import { parseAvatar } from '../domain/avatar'
import { parseDeductions } from '../domain/deductions'
import { parseGender } from '../domain/person'
import { todayISO } from '../domain/dates'
import type { Membership, Ranking } from '../domain/leaderboard'
import type { ActualPay, DayStatus, IncomeItem, OtEntry, PayType, Profile, WorkWeek } from '../domain/types'

// แปลงระหว่างแถวในฐานข้อมูล (snake_case, ตาม supabase/schema.sql) กับชนิดข้อมูลในแอป

export type ProfileRow = {
  user_id: string
  created_at?: string // อ่านอย่างเดียว ไม่ส่งกลับตอนบันทึก
  display_name?: string | null
  birth_year?: number | null
  birth_date?: string | null
  gender?: string | null
  avatar?: unknown
  pay_type?: PayType | null
  work_week?: WorkWeek | null
  salary: number | string
  salary_changes?: { from: string; salary: number | string }[] | null
  deductions?: unknown
  cutoff_overrides?: Record<string, string> | null
  cutoff_day: number | null
  payday: number | null
  payday_overrides?: Record<string, string> | null
  actual_pay?: ActualPay | null
}
export type IncomeItemRow = {
  id: string
  user_id: string
  name: string
  amount: number | string
  per_day: boolean
  sort_order: number
}
export type OtEntryRow = {
  user_id: string
  work_date: string
  status: DayStatus
  leave_paid?: boolean | null
  hours_15: number | string
  hours_1: number | string
  hours_2?: number | string | null
  hours_3: number | string
  note: string | null
}

// คอลัมน์ numeric อาจส่งกลับมาเป็นสตริง จึงแปลงเป็นตัวเลขเสมอ
const num = (v: number | string) => Number(v)

export const profileFromRow = (r: ProfileRow): Profile => ({
  ...(r.created_at ? { startedOn: todayISO(new Date(r.created_at)) } : {}), // วันที่ตามเวลาเครื่องผู้ใช้
  displayName: r.display_name ?? null,
  birthYear: r.birth_year ?? null,
  ...(r.birth_date ? { birthDate: r.birth_date } : {}),
  ...(parseGender(r.gender) ? { gender: parseGender(r.gender) } : {}),
  ...(r.avatar ? { avatar: parseAvatar(r.avatar) } : {}),
  payType: r.pay_type ?? 'monthly',
  workWeek: r.work_week ?? 'mon-fri',
  salary: num(r.salary),
  salaryChanges: (r.salary_changes ?? []).map((c) => ({ from: c.from, salary: num(c.salary) })),
  ...(parseDeductions(r.deductions).length > 0 ? { deductions: parseDeductions(r.deductions) } : {}),
  cutoffDay: r.cutoff_day,
  cutoffOverrides: r.cutoff_overrides ?? {},
  payday: r.payday,
  ...(r.payday_overrides ? { paydayOverrides: r.payday_overrides } : {}),
  ...(r.actual_pay && Object.keys(r.actual_pay).length > 0 ? { actualPay: r.actual_pay } : {}),
})
export const profileToRow = (userId: string, p: Profile) => ({
  user_id: userId,
  display_name: p.displayName ?? null,
  birth_year: p.birthYear ?? null,
  birth_date: p.birthDate ?? null,
  gender: p.gender ?? null,
  avatar: p.avatar ?? null,
  pay_type: p.payType ?? 'monthly',
  work_week: p.workWeek ?? 'mon-fri',
  salary: p.salary,
  salary_changes: p.salaryChanges ?? [],
  ...(p.deductions ? { deductions: p.deductions } : {}), // ไม่มีช่องนี้ = ไม่แตะของเดิมในระบบ
  cutoff_day: p.cutoffDay,
  cutoff_overrides: p.cutoffOverrides ?? {},
  payday: p.payday,
  ...(p.paydayOverrides ? { payday_overrides: p.paydayOverrides } : {}), // ไม่มีช่องนี้ = ไม่แตะของเดิมในระบบ
  ...(p.actualPay ? { actual_pay: p.actualPay } : {}),
  updated_at: new Date().toISOString(),
})

export const itemFromRow = (r: IncomeItemRow): IncomeItem => ({
  id: r.id,
  name: r.name,
  amount: num(r.amount),
  perDay: r.per_day,
  sortOrder: r.sort_order,
})
export const itemToRow = (userId: string, it: IncomeItem): IncomeItemRow => ({
  id: it.id,
  user_id: userId,
  name: it.name,
  amount: it.amount,
  per_day: it.perDay,
  sort_order: it.sortOrder,
})

export const entryFromRow = (r: OtEntryRow): OtEntry => ({
  workDate: r.work_date,
  status: r.status,
  ...(r.status === 'leave' && typeof r.leave_paid === 'boolean' ? { leavePaid: r.leave_paid } : {}),
  hours15: num(r.hours_15),
  hours1: num(r.hours_1),
  hours2: num(r.hours_2 ?? 0),
  hours3: num(r.hours_3),
  note: r.note ?? '',
})
export const entryToRow = (userId: string, e: OtEntry) => ({
  user_id: userId,
  work_date: e.workDate,
  status: e.status,
  leave_paid: e.status === 'leave' ? (e.leavePaid ?? null) : null,
  hours_15: e.hours15,
  hours_1: e.hours1,
  hours_2: e.hours2 ?? 0,
  hours_3: e.hours3,
  note: e.note === '' ? null : e.note,
  updated_at: new Date().toISOString(),
})

export type MemberRow = { display_name: string; joined_on: string }
export const memberFromRow = (r: MemberRow): Membership => ({ displayName: r.display_name, joinedOn: r.joined_on })

/** แถวจากฟังก์ชัน get_leaderboard (มีแค่ผลรวม ไม่มีรหัสผู้ใช้) */
export type RankingRow = {
  place: number
  display_name: string
  avatar_kind: string
  avatar_color: string | null
  level: number
  points: number
  ot_hours: number | string
  is_me: boolean
  players: number
}
export const rankingFromRows = (rows: RankingRow[]): Ranking => ({
  players: rows[0]?.players ?? 0,
  rows: rows.map((r) => ({
    place: r.place,
    name: r.display_name,
    avatar: parseAvatar({ kind: r.avatar_kind === 'letter' ? 'letter' : 'face', color: r.avatar_color }),
    level: r.level,
    points: r.points,
    otHours: num(r.ot_hours),
    isMe: r.is_me,
  })),
})
