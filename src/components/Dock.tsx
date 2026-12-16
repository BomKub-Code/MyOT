import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { PENDING_EVENT } from '../data/offlineRepo'
import { isOfflineRepo, useRepo } from '../data/useRepo'
import { useOnline } from '../lib/useOnline'

export type Toast = { text: string; action?: { label: string; run: () => void } }

/** ข้อความยืนยัน + แถบออฟไลน์ ซ้อนกันเหนือเมนูล่าง (จอกว้าง = ล่างสุดของเนื้อหา) */
export default function Dock({ toast, onNotice }: { toast: Toast | null; onNotice: (text: string) => void }) {
  const { online, pending } = useSync(onNotice)
  // วางที่ body: หน้าที่มีแอนิเมชันเลื่อนจะทำให้ fixed ติดอยู่ในหน้า
  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4.875rem+max(0px,env(safe-area-inset-bottom)-0.5rem))] z-10 flex flex-col wide:bottom-0 wide:left-[calc(5.5rem+env(safe-area-inset-left))]">
      <div aria-live="polite" className="flex justify-center px-[18px] pb-3 wide:pb-6">
        {toast && (
          <div key={toast.text} className="animate-rise-in pointer-events-auto flex min-h-15 w-full max-w-md items-center gap-3 rounded-2xl bg-ink py-2 pr-2 pl-[18px] leading-snug text-on-ink shadow-lg">
            <span className="flex-1">{toast.text}</span>
            {toast.action && (
              <button type="button" onClick={toast.action.run} className="h-11 shrink-0 rounded-xl border-[1.5px] border-current px-4 font-semibold">
                {toast.action.label}
              </button>
            )}
          </div>
        )}
      </div>
      {(!online || pending > 0) && (
        <p role="status" className="pointer-events-auto flex min-h-11 items-center gap-2.5 border-t border-line bg-brand-50 px-[18px] py-2 text-sm wide:pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
            <path d="M7 18h10a4 4 0 0 0 .8-7.9A6 6 0 0 0 9 7.2M6.2 9.8A4.2 4.2 0 0 0 7 18" />
            {!online && <path d="M4 4l16 16" />}
          </svg>
          <span className="flex-1">{online ? 'กำลังส่งบันทึกที่ค้าง…' : 'ออฟไลน์ · ลงต่อได้ตามปกติ'}</span>
          <b className="shrink-0 font-semibold">{pending > 0 ? `รอส่ง ${pending} รายการ` : 'ส่งให้เองเมื่อมีเน็ต'}</b>
        </p>
      )}
    </div>,
    document.body,
  )
}

/** สถานะเน็ตและจำนวนที่ค้างส่ง · เน็ตกลับมาแล้วส่งให้เอง และบอกเมื่อส่งครบ */
function useSync(onNotice: (text: string) => void) {
  const repo = useRepo()
  const online = useOnline()
  const offlineRepo = isOfflineRepo(repo) ? repo : null
  const [pending, setPending] = useState(() => offlineRepo?.pendingCount() ?? 0)
  const notice = useRef(onNotice)
  useEffect(() => {
    notice.current = onNotice
  })

  useEffect(() => {
    if (!offlineRepo) return
    const refresh = () => setPending(offlineRepo.pendingCount())
    window.addEventListener(PENDING_EVENT, refresh)
    return () => window.removeEventListener(PENDING_EVENT, refresh)
  }, [offlineRepo])

  useEffect(() => {
    if (!offlineRepo || !online) return
    const waiting = offlineRepo.pendingCount()
    offlineRepo
      .flush()
      .then((left) => {
        if (waiting > 0 && left === 0) notice.current(`เน็ตกลับมาแล้ว ส่งครบ ${waiting} รายการ`)
      })
      .catch(() => {})
  }, [offlineRepo, online])

  return { online, pending }
}
