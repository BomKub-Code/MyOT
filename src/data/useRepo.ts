import { useMemo } from 'react'
import { useAuth } from '../auth/useAuth'
import { supabase } from '../lib/supabase'
import { withDebugLatency } from './debugLatency'
import { createLocalRepo } from './localRepo'
import { createOfflineRepo, type OfflineRepo } from './offlineRepo'
import type { Repo } from './repo'
import { createSupabaseRepo } from './supabaseRepo'

/**
 * ผู้ใช้ที่ล็อกอินด้วย Google → Supabase (ห่อด้วย offlineRepo ให้จดได้ตอนเน็ตหลุด)
 * โหมดทดลอง (ยังไม่ได้ตั้งค่า Supabase) → เก็บในเบราว์เซอร์
 */
export function useRepo(): Repo {
  const { user } = useAuth()
  const userId = user?.id ?? 'anonymous'
  const useCloud = supabase !== null && user !== null && !user.isGuest
  return useMemo(
    () =>
      withDebugLatency(
        useCloud && supabase ? createOfflineRepo(createSupabaseRepo(supabase, userId), userId) : createLocalRepo(userId),
      ),
    [useCloud, userId],
  )
}

export function isOfflineRepo(repo: Repo): repo is OfflineRepo {
  return 'flush' in repo
}
