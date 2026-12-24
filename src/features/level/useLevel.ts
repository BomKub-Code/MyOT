import { useState } from 'react'
import { useAuth } from '../../auth/useAuth'
import { useCheckinsQuery, useEntriesQuery } from '../../data/queries'
import { todayISO } from '../../domain/dates'
import { levelOf, type Level } from '../../domain/level'

/** Level จากบันทึกทั้งหมด (undefined = ยังโหลดไม่เสร็จ) · ช่วงเดียวกับที่ไกด์ครั้งแรกใช้ จึงไม่โหลดซ้ำ */
export function useLevel(): Level | undefined {
  return useLevelQuery().level
}
export function useLevelQuery(): { level: Level | undefined; error: boolean } {
  const { data, error } = useEntriesQuery({ start: '2000-01-01', end: todayISO() })
  const checkins = useCheckinsQuery()
  const count = checkins.data?.length ?? (checkins.error ? 0 : undefined) // แต้มเช็กอินโหลดไม่ได้ ไม่ให้ทั้งหน้าพัง
  return { level: data && count !== undefined ? levelOf(data, count) : undefined, error }
}

/** Level ที่ผู้ใช้เห็นแล้วบนเครื่องนี้: เปิดครั้งแรกจำไว้เงียบ ๆ ครั้งต่อไปที่สูงขึ้นค่อยแสดงความยินดี */
export function useSeenLevel(level: number): { seen: number; remember: () => void; markSeen: () => void } {
  const key = `myot:level:${useAuth().user?.id ?? 'anonymous'}`
  const [seen, setSeen] = useState(() => {
    const saved = Number(localStorage.getItem(key))
    if (saved > 0) return saved
    localStorage.setItem(key, String(level))
    return level
  })
  const remember = () => localStorage.setItem(key, String(level)) // ครั้งหน้าไม่แจ้งซ้ำ แต่ครั้งนี้ยังแสดงอยู่
  return {
    seen,
    remember,
    markSeen: () => {
      remember()
      setSeen(level)
    },
  }
}
