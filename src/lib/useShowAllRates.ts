import { useState } from 'react'

const KEY = 'myot:show-all-rates'

/** แสดงทุกเรทในหน้าบันทึก (จำไว้ในเครื่อง สำหรับบริษัทที่จ่ายเรทนอกเหนือจากปกติ) */
export function useShowAllRates(): [boolean, (v: boolean) => void] {
  const [value, setValue] = useState(() => localStorage.getItem(KEY) === '1')
  const set = (v: boolean) => {
    if (v) localStorage.setItem(KEY, '1')
    else localStorage.removeItem(KEY)
    setValue(v)
  }
  return [value, set]
}
