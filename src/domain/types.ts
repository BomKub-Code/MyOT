// ตรงกับตารางใน supabase/schema.sql

export type DayStatus = 'work' | 'off' | 'leave'

/** เงินเดือนใหม่ที่ใช้ตั้งแต่วันเริ่มรอบ from */
export type SalaryChange = { from: string; salary: number }

export type Profile = {
  salary: number // เงินเดือนตั้งต้น
  salaryChanges?: SalaryChange[] // ไม่มี = ไม่เคยเปลี่ยน (ข้อมูลเก่าในเครื่องอาจไม่มีช่องนี้)
  cutoffDay: number | null // null = ตัดรอบสิ้นเดือน
  payday: number | null // null = จ่ายสิ้นเดือน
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
  hours15: number
  hours1: number
  hours3: number
  note: string
}
