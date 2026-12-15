import { useEffect, useRef, useState } from 'react'

const MS = 700

/**
 * ตัวเลขวิ่งจากยอดเดิมไปยอดใหม่ และบอกส่วนที่เพิ่มชั่วครู่
 * scope เปลี่ยน (เช่น ดูรอบอื่น) = คนละยอดกัน ไม่วิ่ง · เครื่องที่ตั้งลดการเคลื่อนไหวจะเปลี่ยนทันที
 */
export function useCountUp(value: number, scope: string): { shown: number; gain: number } {
  const [shown, setShown] = useState(value)
  const [gain, setGain] = useState(0)
  const last = useRef({ value, scope })

  useEffect(() => {
    const from = last.current
    last.current = { value, scope }
    if (from.value === value && from.scope === scope) return
    const still = from.scope !== scope || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const start = performance.now()
    let raf = requestAnimationFrame(function tick(now: number) {
      const k = still ? 1 : Math.min(1, (now - start) / MS)
      if (now - start < 20 || still) setGain(from.scope === scope ? Math.max(0, value - from.value) : 0)
      setShown(from.value + (value - from.value) * (1 - (1 - k) ** 3))
      if (k < 1) raf = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(raf)
  }, [value, scope])

  useEffect(() => {
    if (gain === 0) return
    const t = setTimeout(() => setGain(0), 4000)
    return () => clearTimeout(t)
  }, [gain])

  return { shown, gain }
}
