import { useSyncExternalStore } from 'react'

const KEY = 'myot:hide-amounts'
const EVENT = 'myot:hide-amounts-changed'

const read = () => localStorage.getItem(KEY) === '1'
const toggle = () => {
  localStorage.setItem(KEY, read() ? '0' : '1')
  window.dispatchEvent(new Event(EVENT))
}

/** ซ่อน/แสดงยอดเงิน (จำค่าไว้ในเครื่อง) · กดที่เดียว ทุกส่วนที่เปิดอยู่ซ่อนพร้อมกัน */
export function useHideAmounts() {
  const hidden = useSyncExternalStore((notify) => {
    window.addEventListener(EVENT, notify)
    return () => window.removeEventListener(EVENT, notify)
  }, read)
  return { hidden, toggle }
}

export const MASK = '••••••'
