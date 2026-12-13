// ตรงกับตารางใน supabase/schema.sql

export type DayStatus = 'work' | 'off' | 'leave'

export type Profile = {
  salary: number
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
