import { Outlet } from 'react-router'
import { useAuth } from '../auth/useAuth'
import LoginPage from '../pages/LoginPage'

export default function RequireAuth() {
  const { user, loading } = useAuth()
  if (loading) {
    return <main className="flex min-h-dvh items-center justify-center text-ink-muted">กำลังโหลด…</main>
  }
  return user ? <Outlet /> : <LoginPage />
}
