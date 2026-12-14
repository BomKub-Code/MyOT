import type { Profile } from '../domain/types'
import { useProfileQuery } from './queries'

type State = { status: 'loading' } | { status: 'ready'; profile: Profile | null } | { status: 'error' }

/** โปรไฟล์ผู้ใช้ (ใช้ที่จำไว้ → เปิดแอปครั้งถัดไปไม่ต้องรอ) */
export function useProfile(): State {
  const { data, error } = useProfileQuery()
  if (data !== undefined) return { status: 'ready', profile: data }
  return error ? { status: 'error' } : { status: 'loading' }
}
