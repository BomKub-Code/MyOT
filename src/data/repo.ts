import type { ISODate } from '../domain/dates'
import type { IncomeItem, OtEntry, Profile } from '../domain/types'

/** แบบสอบถามตอนลบบัญชี (ไม่ผูกกับตัวผู้ใช้) */
export type DeletionFeedback = { reasons: string[]; note: string }

/** ทุกหน้าเรียกข้อมูลผ่าน interface นี้ จะสลับไปใช้ Supabase ได้โดยไม่ต้องแก้หน้าจอ */
export interface Repo {
  getProfile(): Promise<Profile | null>
  saveProfile(p: Profile): Promise<void>
  listIncomeItems(): Promise<IncomeItem[]>
  replaceIncomeItems(items: IncomeItem[]): Promise<void>
  listEntries(start: ISODate, end: ISODate): Promise<OtEntry[]>
  getEntry(date: ISODate): Promise<OtEntry | null>
  saveEntry(e: OtEntry): Promise<void>
  deleteEntry(date: ISODate): Promise<void>
  /** จำว่าเข้าแอปในวันเหล่านี้ (วันที่มีอยู่แล้วข้ามไป) */
  recordVisits(dates: ISODate[]): Promise<void>
  listVisits(start: ISODate, end: ISODate): Promise<ISODate[]>
  /** ลบบัญชีและข้อมูลทั้งหมดถาวร (ต้องต่อเน็ต) */
  deleteAccount(feedback: DeletionFeedback): Promise<void>
}
