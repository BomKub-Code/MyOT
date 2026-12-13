import { useMemo } from 'react'
import { useAuth } from '../auth/useAuth'
import { supabase } from '../lib/supabase'
import { createLocalRepo } from './localRepo'
import type { Repo } from './repo'
import { createSupabaseRepo } from './supabaseRepo'

/**
 * ผู้ใช้ที่ล็อกอินด้วย Google → เก็บใน Supabase
 * โหมดทดลอง (ยังไม่ได้ตั้งค่า Supabase) → เก็บในเบราว์เซอร์
 */
export function useRepo(): Repo {
  const { user } = useAuth()
  const userId = user?.id ?? 'anonymous'
  const useCloud = supabase !== null && user !== null && !user.isGuest
  return useMemo(
    () => (useCloud && supabase ? createSupabaseRepo(supabase, userId) : createLocalRepo(userId)),
    [useCloud, userId],
  )
}
