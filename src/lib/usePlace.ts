import { useSyncExternalStore } from 'react'
import type { Place } from '../domain/level'

// ฉากหน้าหลัก โรงงานหรือออฟฟิศ: เป็นแค่หน้าตา จึงเก็บในเครื่องเหมือนโหมดสี
const KEY = 'myot:place'
const EVENT = 'myot:place-changed'

const read = (): Place => (localStorage.getItem(KEY) === 'office' ? 'office' : 'factory')

export function usePlace(): [Place, (p: Place) => void] {
  const place = useSyncExternalStore((notify) => {
    window.addEventListener(EVENT, notify)
    return () => window.removeEventListener(EVENT, notify)
  }, read)
  const set = (p: Place) => {
    localStorage.setItem(KEY, p)
    window.dispatchEvent(new Event(EVENT))
  }
  return [place, set]
}
