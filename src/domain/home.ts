/** คำทักทายตามเวลาเครื่อง (กะดึกหลังเที่ยงคืนใช้ "สวัสดี" เฉย ๆ) */
export function greeting(hour: number): string {
  if (hour < 5) return 'สวัสดี'
  if (hour < 12) return 'สวัสดีตอนเช้า'
  if (hour < 16) return 'สวัสดีตอนบ่าย'
  if (hour < 19) return 'สวัสดีตอนเย็น'
  return 'สวัสดีตอนค่ำ'
}
