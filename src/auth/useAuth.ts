import { createContext, useContext } from 'react'

export type AppUser = { id: string; email: string | null; isGuest: boolean }

export type AuthState = {
  user: AppUser | null
  loading: boolean
  signInWithGoogle: () => Promise<void>
  /** โหมดทดลอง: ใช้ตอนพัฒนาเมื่อยังไม่ได้ตั้งค่า Supabase */
  signInAsGuest: (() => void) | null
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth ต้องใช้ภายใน <AuthProvider>')
  return ctx
}
