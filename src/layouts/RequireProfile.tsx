import { Navigate, Outlet } from 'react-router'
import { useProfile } from '../data/useProfile'

/** ผู้ใช้ใหม่ที่ยังไม่ได้ตั้งค่ารายได้ จะถูกพาไปหน้า /setup ก่อน */
export default function RequireProfile() {
  const state = useProfile()
  if (state.status === 'loading') {
    return <main className="flex min-h-dvh items-center justify-center text-ink-muted">กำลังโหลด…</main>
  }
  if (state.status === 'error') {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
        <p>โหลดข้อมูลไม่สำเร็จ</p>
        <button type="button" onClick={() => window.location.reload()} className="h-11 rounded-xl border border-line bg-card px-4 font-semibold text-sage-700">
          ลองใหม่
        </button>
      </main>
    )
  }
  return state.profile ? <Outlet /> : <Navigate to="/setup" replace />
}
