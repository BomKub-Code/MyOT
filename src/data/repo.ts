import type { ISODate } from '../domain/dates'
import type { Membership, Ranking, RankPeriod } from '../domain/leaderboard'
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
  /** ลงหลายวันในครั้งเดียว · remove = วันที่ลบออกพร้อมกัน (ใช้ตอนยกเลิกทั้งชุด) */
  writeEntries(save: OtEntry[], remove?: ISODate[]): Promise<void>
  /** รูปที่ผู้ใช้อัปโหลดเอง (data URL ที่ย่อแล้ว) · บันทึก null = ลบรูป */
  getAvatarImage(): Promise<string | null>
  saveAvatarImage(image: string | null): Promise<void>
  /** จำว่าเข้าแอปในวันเหล่านี้ (วันที่มีอยู่แล้วข้ามไป) · ผู้ดูแลใช้ดูภาพรวม แอปไม่ได้แสดง */
  recordVisits(dates: ISODate[]): Promise<void>
  /** วันที่เช็กอินไว้ (ได้แต้มวันละครั้ง) */
  listCheckins(): Promise<ISODate[]>
  /** เช็กอินของวันนี้ · วันที่มีอยู่แล้วข้ามไป ไม่มีคำสั่งลบ */
  checkIn(date: ISODate): Promise<void>
  /** อันดับ (ต้องต่อเน็ต) · null = ยังไม่เข้าร่วม */
  getMembership(): Promise<Membership | null>
  /** เข้าร่วม หรือเปลี่ยนชื่อที่แสดงถ้าเข้าร่วมอยู่แล้ว */
  joinLeaderboard(displayName: string): Promise<Membership>
  leaveLeaderboard(): Promise<void>
  getRanking(period: RankPeriod): Promise<Ranking>
  /** ลบบัญชีและข้อมูลทั้งหมดถาวร (ต้องต่อเน็ต) */
  deleteAccount(feedback: DeletionFeedback): Promise<void>
}
