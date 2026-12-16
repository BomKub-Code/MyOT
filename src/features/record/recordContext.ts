import { createContext, useContext } from 'react'
import type { ISODate } from '../../domain/dates'
import type { RecordKind } from '../../domain/dayRecord'

export type RecordActions = {
  /** เปิดแผ่นลงบันทึก · step = ข้ามไปขั้นใส่ชั่วโมงของแบบนั้นเลย */
  open: (date: ISODate, step?: 'ot' | 'holiday') => void
  /** เปิดแผ่นเดียวกันแต่ลงหลายวันพร้อมกัน · onSaved = ลงสำเร็จแล้ว */
  openMany: (dates: ISODate[], onSaved: () => void) => void
  /** บันทึกแบบแตะครั้งเดียวจบ */
  saveKind: (date: ISODate, kind: RecordKind) => Promise<void>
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
