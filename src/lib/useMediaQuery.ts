import { useSyncExternalStore } from 'react'

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (notify) => {
      const m = window.matchMedia(query)
      m.addEventListener('change', notify)
      return () => m.removeEventListener('change', notify)
    },
    () => window.matchMedia(query).matches,
  )
}

/** กว้างพอสำหรับ 2 คอลัมน์ (ตรงกับ duo ใน index.css): หน้าหลักมีปฏิทินอยู่ข้าง ๆ จึงไม่ต้องมีแท็บปฏิทิน */
export const useIsDuo = () => useMediaQuery('(min-width: 740px)')
