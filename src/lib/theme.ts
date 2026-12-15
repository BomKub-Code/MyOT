import { useEffect, useState } from 'react'

/** โหมดสี: ตามเครื่อง / สว่าง / มืด (เก็บในเครื่อง ไม่ผูกกับบัญชี) */
export type ThemePref = 'system' | 'light' | 'dark'

// ต้องตรงกับสคริปต์ใน index.html ที่ตั้งสีก่อนหน้าเว็บแสดง (กันหน้าขาวกะพริบ)
const KEY = 'myot:theme'
const BG = { light: '#F6F5F1', dark: '#151917' } as const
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

/** สีหลักของแอป (เก็บในเครื่อง) · sage = ค่าเริ่มต้น */
export type Accent = 'sage' | 'blue' | 'purple' | 'rose' | 'graphite'
const ACCENT_KEY = 'myot:accent'
const ACCENT_EVENT = 'myot:accent-changed'
const ACCENTS: Accent[] = ['sage', 'blue', 'purple', 'rose', 'graphite']

/** ชื่อและสีตัวอย่าง (สีปุ่มโหมดสว่าง) สำหรับหน้าตั้งค่า */
export const ACCENT_OPTIONS: { value: Accent; label: string; swatch: string }[] = [
  { value: 'sage', label: 'เขียวเซจ', swatch: '#4E7A63' },
  { value: 'blue', label: 'ฟ้าคราม', swatch: '#3F6E9A' },
  { value: 'purple', label: 'ม่วง', swatch: '#6A5394' },
  { value: 'rose', label: 'ชมพูกุหลาบ', swatch: '#A14D63' },
  { value: 'graphite', label: 'เทาเข้ม', swatch: '#4C5459' },
]

export function getAccent(): Accent {
  const v = localStorage.getItem(ACCENT_KEY) as Accent | null
  return v && ACCENTS.includes(v) ? v : 'sage'
}

export function applyAccent(accent: Accent = getAccent()) {
  if (accent === 'sage') delete document.documentElement.dataset.accent
  else document.documentElement.dataset.accent = accent
}

export function setAccent(accent: Accent) {
  if (accent === 'sage') localStorage.removeItem(ACCENT_KEY)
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
