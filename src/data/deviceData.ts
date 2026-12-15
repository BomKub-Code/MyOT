import { queryCache } from './queryCache'

const CACHE_PREFIX = 'myot:cache:'

const hasUnsent = (raw: string | null) => {
  try {
    return ((JSON.parse(raw ?? '{}') as { pending?: unknown[] }).pending?.length ?? 0) > 0
  } catch {
    return false
  }
}

/**
 * ลบสำเนาเงินเดือนและบันทึกออกจากเครื่อง (ข้อมูลบนระบบไม่เปลี่ยน)
 * - userId: ผู้ใช้กดออกจากระบบเอง → ลบของคนนั้นทั้งหมด (หน้าจอเตือนเรื่องรายการค้างส่งไปแล้ว)
 * - สำเนาของบัญชีอื่นที่ค้างอยู่ในเครื่องลบด้วย ยกเว้นที่ยังมีรายการไม่ได้ส่ง กันข้อมูลหาย
 * การตั้งค่าหน้าจอ (โหมดสี สีหลัก ซ่อนยอด) ไม่ลบ
 */
export function clearDeviceData(userId: string | null, storage: Storage = localStorage) {
  const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter((k) => k?.startsWith(CACHE_PREFIX))
  for (const key of keys as string[]) {
    if (key === CACHE_PREFIX + userId || !hasUnsent(storage.getItem(key))) storage.removeItem(key)
  }
  queryCache.clear()
}
