import { useEffect } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'

/** แจ้งเมื่อแอปพร้อมใช้แบบออฟไลน์ และเมื่อมีเวอร์ชันใหม่ */
export default function PwaUpdater() {
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW()

  useEffect(() => {
    if (!offlineReady) return
    const t = setTimeout(() => setOfflineReady(false), 4000)
    return () => clearTimeout(t)
  }, [offlineReady, setOfflineReady])

  if (!offlineReady && !needRefresh) return null
  return (
    <div
      role="status"
      className="fixed inset-x-0 top-0 z-20 mx-auto flex max-w-md items-center gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]"
    >
      <div className="animate-drop-in flex flex-1 items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-sm text-on-ink shadow-lg">
        <span className="flex-1">
          {needRefresh ? 'มีเวอร์ชันใหม่ของแอป' : 'แอปพร้อมใช้งานแม้ไม่มีเน็ตแล้ว'}
        </span>
        {needRefresh && (
          <>
            <button type="button" onClick={() => setNeedRefresh(false)} className="h-10 px-2 text-on-ink-muted">
              ภายหลัง
            </button>
            <button
              type="button"
              onClick={() => updateServiceWorker(true)}
              className="h-10 rounded-xl bg-brand-600 px-3 font-semibold"
            >
              อัปเดต
            </button>
          </>
        )}
      </div>
    </div>
  )
}
