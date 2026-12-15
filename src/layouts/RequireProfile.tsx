import AppSplash from '../components/AppSplash'
import { Navigate, Outlet } from 'react-router'
import { useProfile } from '../data/useProfile'

/** ผู้ใช้ใหม่ที่ยังไม่ได้ตั้งค่ารายได้ จะถูกพาไปหน้า /setup ก่อน · ผู้ใช้เดิมที่ยังไม่มีชื่อ ไปหน้า /welcome ครั้งเดียว */
export default function RequireProfile() {
  const state = useProfile()
  if (state.status === 'loading') {
    return <AppSplash />
  }
  if (state.status === 'error') {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
        <p>โหลดข้อมูลไม่สำเร็จ</p>
        <button type="button" onClick={() => window.location.reload()} className="h-11 rounded-xl border border-line bg-card px-4 font-semibold text-brand-700">
          ลองใหม่
        </button>
      </main>
    )
  }
  if (!state.profile) return <Navigate to="/setup" replace />
  if (!state.profile.displayName) return <Navigate to="/welcome" replace />
  return <Outlet />
}
