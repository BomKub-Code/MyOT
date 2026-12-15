import { createContext, useContext } from 'react'

/** sessionStorage: ลบบัญชีเพิ่งเสร็จ → หน้าเข้าสู่ระบบขึ้นข้อความยืนยันครั้งเดียว */
export const DELETED_KEY = 'myot:account-deleted'

export type AppUser = { id: string; email: string | null; isGuest: boolean; photoUrl?: string | null }

export type AuthState = {
  user: AppUser | null
  loading: boolean
  signInWithGoogle: () => Promise<void>
  /** โหมดทดลอง: ใช้ตอนพัฒนาเมื่อยังไม่ได้ตั้งค่า Supabase */
  signInAsGuest: (() => void) | null
  signOut: () => Promise<void>
  /** หลังลบบัญชีแล้ว: ล้างการล็อกอินในเครื่อง (บัญชีบนระบบไม่มีแล้ว จึงไม่ต้องแจ้งออกจากระบบ) */
  forgetAccount: () => Promise<void>
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth ต้องใช้ภายใน <AuthProvider>')
  return ctx
}
