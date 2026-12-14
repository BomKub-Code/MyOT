import { useEffect, useState } from 'react'
import { PENDING_EVENT } from '../data/offlineRepo'
import { isOfflineRepo, useRepo } from '../data/useRepo'
import { useOnline } from '../lib/useOnline'

/** แถบบอกสถานะเน็ตและรายการที่ยังส่งขึ้นระบบไม่ได้ */
export default function SyncStatus() {
  const repo = useRepo()
  const online = useOnline()
  const offlineRepo = isOfflineRepo(repo) ? repo : null
  const [pending, setPending] = useState(() => offlineRepo?.pendingCount() ?? 0)

  useEffect(() => {
    if (!offlineRepo) return
    const refresh = () => setPending(offlineRepo.pendingCount())
    window.addEventListener(PENDING_EVENT, refresh)
    return () => window.removeEventListener(PENDING_EVENT, refresh)
  }, [offlineRepo])

  // เน็ตกลับมา (หรือเปิดแอปแล้วมีของค้าง) → ส่งขึ้นระบบ
  useEffect(() => {
    if (offlineRepo && online) offlineRepo.flush().catch(() => {})
  }, [offlineRepo, online])

  if (online && pending === 0) return null
  return (
    <div
      role="status"
      className={`animate-drop-in mb-3 flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm ${
        online ? 'bg-sage-50 text-sage-700' : 'bg-[#ECEBE7] text-[#3F4548]'
      }`}
    >
      <span className={`size-2 shrink-0 rounded-full ${online ? 'bg-sage-600' : 'bg-[#8A8F91]'}`} aria-hidden="true" />
      {online
        ? `กำลังส่งบันทึกที่ค้าง ${pending} รายการ…`
        : pending > 0
          ? `ออฟไลน์อยู่ · มี ${pending} รายการรอส่ง จะส่งเองเมื่อมีเน็ต`
          : 'ออฟไลน์อยู่ · บันทึกได้ตามปกติ จะส่งขึ้นระบบเมื่อมีเน็ต'}
    </div>
  )
}
