import AppSplash from '../components/AppSplash'
import { Outlet } from 'react-router'
import { useAuth } from '../auth/useAuth'
import LoginPage from '../pages/LoginPage'

export default function RequireAuth() {
  const { user, loading } = useAuth()
  if (loading) {
    return <AppSplash />
  }
  return user ? <Outlet /> : <LoginPage />
}
