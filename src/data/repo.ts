import type { ISODate } from '../domain/dates'
import type { IncomeItem, OtEntry, Profile } from '../domain/types'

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
}
