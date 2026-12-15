import { useEffect, useState, useSyncExternalStore } from 'react'

/** โหมดสี: ตามเครื่อง / สว่าง / มืด (เก็บในเครื่อง ไม่ผูกกับบัญชี) */
export type ThemePref = 'system' | 'light' | 'dark'

// ต้องตรงกับสคริปต์ใน index.html ที่ตั้งสีก่อนหน้าเว็บแสดง (กันหน้าขาวกะพริบ)
const KEY = 'myot:theme'
const BG = { light: '#E8EBF1', dark: '#141B2A' } as const
const EVENT = 'myot:theme-changed'

const darkQuery = () => window.matchMedia('(prefers-color-scheme: dark)')

export function getThemePref(): ThemePref {
  const v = localStorage.getItem(KEY)
  return v === 'light' || v === 'dark' ? v : 'system'
}

export function applyTheme(pref: ThemePref = getThemePref()) {
  const mode = pref === 'system' ? (darkQuery().matches ? 'dark' : 'light') : pref
  document.documentElement.dataset.theme = mode
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BG[mode])
}

/** ให้สีทั้งแอปค่อย ๆ เปลี่ยน (0.25 วิ) แทนการสลับทันที · ปิดเมื่อเครื่องตั้ง "ลดการเคลื่อนไหว" */
let fadeTimer: ReturnType<typeof setTimeout> | undefined
function fadeColors(change: () => void) {
  const root = document.documentElement
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return change()
  root.classList.add('theme-changing')
  change()
  clearTimeout(fadeTimer)
  fadeTimer = setTimeout(() => root.classList.remove('theme-changing'), 300)
}

export function setThemePref(pref: ThemePref) {
  if (pref === 'system') localStorage.removeItem(KEY)
  else localStorage.setItem(KEY, pref)
  fadeColors(() => applyTheme(pref))
  window.dispatchEvent(new Event(EVENT))
}

/** เรียกครั้งเดียวตอนเปิดแอป: ถ้าเลือก "ตามเครื่อง" ให้เปลี่ยนตามเครื่องทันทีที่เครื่องสลับโหมด */
export function watchSystemTheme() {
  applyTheme()
  applyAccent()
  darkQuery().addEventListener('change', () => {
    if (getThemePref() === 'system') applyTheme('system')
  })
}

export function useThemePref(): [ThemePref, (p: ThemePref) => void] {
  const [pref, setPref] = useState(getThemePref)
  useEffect(() => {
    const sync = () => setPref(getThemePref())
    window.addEventListener(EVENT, sync)
    return () => window.removeEventListener(EVENT, sync)
  }, [])
  return [pref, setThemePref]
}

/** ชุดสีของแอป (เก็บในเครื่อง) · dusk = ค่าเริ่มต้น · ค่าเก่าที่ไม่มีแล้ว (เช่น blue) กลับมาใช้ค่าเริ่มต้น */
export type Accent = 'dusk' | 'coffee' | 'dawn'
const ACCENT_KEY = 'myot:accent'
const ACCENT_EVENT = 'myot:accent-changed'

/** ชื่อและสีตัวอย่าง สำหรับหน้าตั้งค่า */
export const ACCENT_OPTIONS: { value: Accent; label: string; swatch: string }[] = [
  { value: 'dusk', label: 'หลังเลิกกะ', swatch: '#3C4A66' },
  { value: 'coffee', label: 'กาแฟเย็นชืด', swatch: '#5B4A42' },
  { value: 'dawn', label: 'ก่อนฟ้าสาง', swatch: '#4B4670' },
]

export function getAccent(): Accent {
  return ACCENT_OPTIONS.find((o) => o.value === localStorage.getItem(ACCENT_KEY))?.value ?? 'dusk'
}

export function applyAccent(accent: Accent = getAccent()) {
  if (accent === 'dusk') delete document.documentElement.dataset.accent
  else document.documentElement.dataset.accent = accent
}

export function setAccent(accent: Accent) {
  if (accent === 'dusk') localStorage.removeItem(ACCENT_KEY)
  else localStorage.setItem(ACCENT_KEY, accent)
  fadeColors(() => applyAccent(accent))
  window.dispatchEvent(new Event(ACCENT_EVENT))
}

export function useAccent(): [Accent, (a: Accent) => void] {
  const [accent, setState] = useState(getAccent)
  useEffect(() => {
    const sync = () => setState(getAccent())
    window.addEventListener(ACCENT_EVENT, sync)
    return () => window.removeEventListener(ACCENT_EVENT, sync)
  }, [])
  return [accent, setAccent]
}

/** โหมดมืดที่ใช้อยู่จริง (รวมกรณี "ตามเครื่อง") · ใช้กับภาพวาดที่สลับสีด้วย CSS ไม่ได้ */
export function useIsDark(): boolean {
  return useSyncExternalStore(
    (notify) => {
      const o = new MutationObserver(notify)
      o.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
      return () => o.disconnect()
    },
    () => document.documentElement.dataset.theme === 'dark',
  )
}
