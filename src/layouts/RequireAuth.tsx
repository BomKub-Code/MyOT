import AppSplash from '../components/AppSplash'
import { Outlet, ScrollRestoration } from 'react-router'
import { useAuth } from '../auth/useAuth'
import LoginPage from '../pages/LoginPage'

export default function RequireAuth() {
  const { user, loading } = useAuth()
  if (loading) {
    return <AppSplash />
  }
  return user ? (
    <>
      <Outlet />
      {/* เปลี่ยนหน้า = เริ่มจากบนสุด · กดย้อนกลับ = อยู่ตรงเดิม */}
      <ScrollRestoration />
    </>
  ) : <LoginPage />
}
