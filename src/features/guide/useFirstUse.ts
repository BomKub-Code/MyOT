import { useEffect, useState } from 'react'
import { useAuth } from '../../auth/useAuth'
import { useEntriesQuery } from '../../data/queries'
import type { ISODate } from '../../domain/dates'

const keyOf = (uid: string) => `myot:guide-seen:${uid}`

/**
 * ผู้ใช้ที่ยังไม่เคยบันทึกเลย และยังไม่เคยเห็นไกด์บนเครื่องนี้
 * ถามรายการบันทึกเฉพาะตอนที่ยังไม่เคยเห็นไกด์ · คนที่มีบันทึกอยู่แล้วจะถูกจำว่าเห็นแล้วเงียบ ๆ
 */
export function useFirstUse(today: ISODate): { firstUse: boolean; markSeen: () => void } {
  const uid = useAuth().user?.id ?? 'anonymous'
  const [seen] = useState(() => localStorage.getItem(keyOf(uid)) === '1')
  const entries = useEntriesQuery(seen ? null : { start: '2000-01-01', end: today }).data
  const hasEntries = (entries?.length ?? 0) > 0
  useEffect(() => {
    if (hasEntries) localStorage.setItem(keyOf(uid), '1')
  }, [hasEntries, uid])
  return { firstUse: !seen && entries?.length === 0, markSeen: () => localStorage.setItem(keyOf(uid), '1') }
}
