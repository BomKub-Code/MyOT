// ตรงกับตารางใน supabase/schema.sql

import type { Avatar } from './avatar'
import type { Gender } from './person'

export type DayStatus = 'work' | 'off' | 'leave'

/** วันตัดรอบที่เลื่อนเฉพาะบางเดือน: "YYYY-MM" (เดือนของรอบ) → วันตัดรอบ YYYY-MM-DD */
export type CutoffOverrides = Record<string, string>
/** วันเงินออกที่เลื่อนเฉพาะบางเดือน: เดือนของรอบ → วันที่ เช่น {"2026-12": "2026-12-29"} */
export type PaydayOverrides = Record<string, string>

/** monthly = เงินเดือน, daily = ค่าแรงรายวัน (ได้เฉพาะวันที่มาทำงาน) */
export type PayType = 'monthly' | 'daily'

/** วันทำงานปกติ: จันทร์–ศุกร์ หรือ จันทร์–เสาร์ */
export type WorkWeek = 'mon-fri' | 'mon-sat'

/** เงินเดือน (หรือค่าแรงรายวัน) ใหม่ที่ใช้ตั้งแต่วันเริ่มรอบ from */
export type SalaryChange = { from: string; salary: number }

/** รายการหักของรอบหนึ่ง · sso: auto = แอปคิด 5% ให้, ตัวเลข = บาทตามสลิป, null = ไม่หัก */
export type Deductions = {
  sso: 'auto' | number | null
  fund: { unit: 'percent' | 'baht'; value: number } | null // กองทุนสำรองเลี้ยงชีพ เฉพาะส่วนของตัวเอง
  others: { name: string; amount: number }[] // บาทต่อเดือน
}
/** รายการหักที่ใช้ตั้งแต่วันเริ่มรอบ from */
export type DeductionChange = Deductions & { from: string }

/** เงินที่เข้าจริงของรอบหนึ่ง · lines = ตัวเลขในสลิปเฉพาะบรรทัดที่กรอก (OT เป็นชั่วโมง นอกนั้นเป็นบาท) */
export type PayRecord = { total: number; lines?: Record<string, number> }
/** เดือนของรอบ "YYYY-MM" → เงินที่เข้าจริง */
export type ActualPay = Record<string, PayRecord>

export type Profile = {
  startedOn?: string // วันที่เริ่มใช้แอป YYYY-MM-DD (อ่านจาก created_at ไม่มี = ไม่จำกัดวันย้อนหลัง)
  displayName?: string | null // ชื่อที่อยากให้เรียก (ไม่มี = ยังไม่ได้ตั้ง → ถามครั้งเดียว)
  avatar?: Avatar | null // แบบรูปโปรไฟล์ (ไม่มี = ตัวละครพื้นเทาฟ้า)
  birthDate?: string | null // วันเกิด YYYY-MM-DD (ไม่บังคับ)
  birthYear?: number | null // ปีเกิด ค.ศ. จากอายุที่ผู้ใช้ใส่ (ไม่บังคับ)
  gender?: Gender | null // เพศ (ไม่บังคับ ไม่มี = ไม่ระบุ)
  payType?: PayType // ไม่มี = monthly (ข้อมูลเก่าในเครื่องอาจไม่มีช่องนี้)
  workWeek?: WorkWeek // ไม่มี = mon-fri
  salary: number // เงินเดือนตั้งต้น หรือค่าแรงต่อวันตั้งต้น ตาม payType · 0 = ยังไม่ใส่ (ดู hasWage)
  salaryChanges?: SalaryChange[] // ไม่มี = ไม่เคยเปลี่ยน (ข้อมูลเก่าในเครื่องอาจไม่มีช่องนี้)
  deductions?: DeductionChange[] // ไม่มี = ไม่เคยตั้งรายการหัก
  cutoffDay: number | null // null = ตัดรอบสิ้นเดือน
  cutoffOverrides?: CutoffOverrides // เดือนที่ตัดรอบไม่ตรงวันปกติ (ไม่มี = ไม่เคยเลื่อน)
  payday: number | null // null = จ่ายสิ้นเดือน
  paydayOverrides?: PaydayOverrides // เดือนที่เงินออกไม่ตรงวันปกติ (ไม่มี = ไม่เคยเลื่อน)
  actualPay?: ActualPay // ยอดจากสลิปที่ผู้ใช้กรอกไว้เทียบ (ไม่มี = ไม่เคยกรอก)
}

export type IncomeItem = {
  id: string
  name: string
  amount: number
  perDay: boolean // true = จ่ายต่อวันที่มาทำงาน
  sortOrder: number
}

export type OtEntry = {
  workDate: string // YYYY-MM-DD
  status: DayStatus
  leavePaid?: boolean | null // วันลาได้เงินไหม (ไม่มี = ลงไว้ก่อนแยกประเภท: รายเดือนนับว่าได้ รายวันนับว่าไม่ได้)
  hours15: number
  hours1: number
  hours2?: number // เรท 2 เท่า (สองแรง) ไม่มี = 0 (ข้อมูลเก่าในเครื่องอาจไม่มีช่องนี้)
  hours3: number
  note: string
}
