import { createContext, useContext } from 'react'
import type { ISODate } from '../../domain/dates'
import type { RecordKind } from '../../domain/dayRecord'
import type { Profile } from '../../domain/types'

export type RecordActions = {
  /** เปิดแผ่นลงบันทึก · step = ข้ามไปขั้นใส่ชั่วโมงของแบบนั้นเลย */
  open: (date: ISODate, step?: 'ot' | 'holiday') => void
  /** เปิดแผ่นเดียวกันแต่ลงหลายวันพร้อมกัน · onSaved = ลงสำเร็จแล้ว */
  openMany: (dates: ISODate[], onSaved: () => void) => void
  /** บันทึกแบบแตะครั้งเดียวจบ */
  saveKind: (date: ISODate, kind: RecordKind) => Promise<void>
  /** แก้โปรไฟล์แล้วบอกผล กด “ยกเลิก” ได้ (undo ทำกับโปรไฟล์ล่าสุด จึงไม่ทับสิ่งที่แก้ทีหลัง) */
  changeProfile: (change: (p: Profile) => Profile, undo: (p: Profile) => Profile, text: string, undoneText: string) => Promise<void>
  /** วันที่เลือกอยู่ในปฏิทิน: ปุ่มลงบันทึกในเมนูจะเปิดวันนั้น */
  calendarDay: ISODate | null
  setCalendarDay: (d: ISODate | null) => void
}

export const RecordContext = createContext<RecordActions | null>(null)

export function useRecord(): RecordActions {
  const v = useContext(RecordContext)
  if (!v) throw new Error('useRecord ต้องอยู่ใน RecordProvider')
  return v
}
