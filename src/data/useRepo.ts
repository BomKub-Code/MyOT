import { useMemo } from 'react'
import { useAuth } from '../auth/useAuth'
import { createLocalRepo } from './localRepo'
import type { Repo } from './repo'

/**
 * ตอนนี้ใช้ที่เก็บในเครื่องไปก่อน
 * TODO(ฟีเจอร์ถัดไป): เมื่อตั้งค่า Supabase แล้ว ให้คืน Supabase repo สำหรับผู้ใช้ที่ไม่ใช่ guest
 */
export function useRepo(): Repo {
  const { user } = useAuth()
  const userId = user?.id ?? 'anonymous'
  return useMemo(() => createLocalRepo(userId), [userId])
}
