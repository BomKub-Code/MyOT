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

export function setThemePref(pref: ThemePref) {
  if (pref === 'system') localStorage.removeItem(KEY)
  else localStorage.setItem(KEY, pref)
  applyTheme(pref)
  window.dispatchEvent(new Event(EVENT))
}

/** เรียกครั้งเดียวตอนเปิดแอป: ถ้าเลือก "ตามเครื่อง" ให้เปลี่ยนตามเครื่องทันทีที่เครื่องสลับโหมด */
export function watchSystemTheme() {
  applyTheme()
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
