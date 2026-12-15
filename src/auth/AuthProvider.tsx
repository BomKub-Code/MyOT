import { useEffect, useState, type ReactNode } from 'react'
import { clearDeviceData } from '../data/deviceData'
import { queryCache } from '../data/queryCache'
import { supabase } from '../lib/supabase'
import { AuthContext, DELETED_KEY, type AppUser } from './useAuth'

const GUEST_KEY = 'myot:guest'
const GUEST: AppUser = { id: 'guest', email: null, isGuest: true }

/** รูปบัญชี Google แสดงเฉพาะเมื่อผู้ใช้เลือกใช้เอง */
const googlePhoto = (meta: Record<string, unknown> | undefined): string | null => {
  const url = meta?.avatar_url ?? meta?.picture
  return typeof url === 'string' && url.startsWith('https://') ? url : null
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(() =>
    !supabase && localStorage.getItem(GUEST_KEY) ? GUEST : null,
  )
  const [loading, setLoading] = useState(supabase !== null)

  useEffect(() => {
    if (!supabase) return
    const toUser = (u: { id: string; email?: string; user_metadata?: Record<string, unknown> } | null | undefined): AppUser | null =>
      u ? { id: u.id, email: u.email ?? null, isGuest: false, photoUrl: googlePhoto(u.user_metadata) } : null
    supabase.auth.getSession().then(({ data, error }) => {
      // ไม่มีใครล็อกอินอยู่ → ไม่ทิ้งสำเนาเงินเดือนไว้ในเครื่อง (เน็ตหลุดจะมี error ไม่นับว่าออกจากระบบ)
      if (!error && !data.session) clearDeviceData(null)
      setUser(toUser(data.session?.user))
      setLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(toUser(session?.user))
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const signInWithGoogle = async () => {
    if (!supabase) throw new Error('ยังไม่ได้ตั้งค่า Supabase')
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (error) throw error
  }

  const signInAsGuest =
    !supabase && import.meta.env.DEV
      ? () => {
          localStorage.setItem(GUEST_KEY, '1')
          setUser(GUEST)
        }
      : null

  const signOut = async () => {
    if (supabase) {
      const leaving = user?.id ?? null
      const { error } = await supabase.auth.signOut()
      if (error) throw error
      clearDeviceData(leaving) // ออกสำเร็จแล้วค่อยลบ
    } else {
      queryCache.clear()
      localStorage.removeItem(GUEST_KEY)
      setUser(null)
    }
  }

  const forgetAccount = async () => {
    queryCache.clear()
    sessionStorage.setItem(DELETED_KEY, '1') // หน้าเข้าสู่ระบบจะขึ้นข้อความยืนยันครั้งเดียว
    if (supabase) {
      await supabase.auth.signOut({ scope: 'local' })
    } else {
      localStorage.removeItem(GUEST_KEY)
      setUser(null)
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, signInWithGoogle, signInAsGuest, signOut, forgetAccount }}>
      {children}
    </AuthContext.Provider>
  )
}
