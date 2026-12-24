import { useSyncExternalStore } from 'react'

const KEY = 'myot:slip-later'
const listeners = new Set<() => void>()
const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}

/** กด "ไว้ทีหลัง" ของรอบไหน (วันเริ่มรอบ) จำไว้ในเครื่อง · การ์ดถามกับแถวเล็กเห็นค่าเดียวกันทันที */
export function useSlipLater(cycleStart: string): [boolean, () => void] {
  const later = useSyncExternalStore(subscribe, () => localStorage.getItem(KEY) === cycleStart)
  const set = () => {
    localStorage.setItem(KEY, cycleStart)
    listeners.forEach((fn) => fn())
  }
  return [later, set]
}
