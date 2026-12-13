import { useEffect, useState } from 'react'

const KEY = 'myot:hide-amounts'

/** ซ่อน/แสดงยอดเงิน (จำค่าไว้ในเครื่อง ใช้ร่วมกันทุกหน้า) */
export function useHideAmounts() {
  const [hidden, setHidden] = useState(() => localStorage.getItem(KEY) === '1')
  useEffect(() => {
    localStorage.setItem(KEY, hidden ? '1' : '0')
  }, [hidden])
  return { hidden, toggle: () => setHidden((h) => !h) }
}

export const MASK = '••••••'
